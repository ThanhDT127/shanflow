// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent } from '@shared/protocol'
import { trace } from '../components/lib/trace'

type Delta = Extract<AgentEvent, { type: 'assistant.delta' | 'thinking.delta' | 'output.delta' }>
type Tokens = Extract<AgentEvent, { type: 'tokens' }>

export const BACKGROUND_FLUSH_MS = 125

const isDelta = (e: AgentEvent): e is Delta =>
  e.type === 'assistant.delta' || e.type === 'thinking.delta' || (e.type === 'output.delta' && !e.replace)

const log = trace('event')

const sessionOf = (e: AgentEvent): string | undefined => (e as { sessionId?: string }).sessionId

function joined(held: Delta, e: Delta): Delta | null {
  if (held.type === 'output.delta' && e.type === 'output.delta')
    return held.actionId === e.actionId ? { ...held, chunk: held.chunk + e.chunk } : null
  if (held.type === 'output.delta' || e.type === 'output.delta' || held.type !== e.type) return null
  return held.turnId === e.turnId && held.itemId === e.itemId ? { ...held, text: held.text + e.text } : null
}

class Held {
  private readonly deltas = new Map<string, Delta[]>()
  private readonly tokens = new Map<string, Tokens>()

  public get size(): number {
    return this.deltas.size + this.tokens.size
  }

  public hold(sid: string, e: Delta | Tokens): void {
    if (e.type === 'tokens') return void this.tokens.set(sid, e)
    const list = this.deltas.get(sid)
    if (!list) return void this.deltas.set(sid, [e])
    const last = list.at(-1)!
    const both = joined(last, e)
    if (both) list[list.length - 1] = both
    else list.push(e)
  }

  public take(sid: string): AgentEvent[] {
    const out: AgentEvent[] = this.deltas.get(sid) ?? []
    const tokens = this.tokens.get(sid)
    this.deltas.delete(sid)
    this.tokens.delete(sid)
    return tokens ? [...out, tokens] : out
  }

  public sessions(): string[] {
    return [...new Set([...this.deltas.keys(), ...this.tokens.keys()])]
  }
}

export interface Intake {
  (event: AgentEvent): void
  release(sid: string): void
}

export function eventIntake(
  apply: (event: AgentEvent) => void,
  shown?: () => string | null | undefined,
  applyAll: (events: AgentEvent[]) => void = (events) => events.forEach(apply)
): Intake {
  let queued: AgentEvent[] | null = null
  const held = new Held()
  let timer: ReturnType<typeof setTimeout> | undefined
  const isolated = <T>(run: (x: T) => void, x: T, what: string): void => {
    try {
      run(x)
    } catch (err) {
      log.error('event failed', what, err)
    }
  }
  const flush = (events: AgentEvent[]): void => {
    if (events.length) isolated(applyAll, events, 'held')
  }
  const release = (sid: string): void => flush(held.take(sid))
  const releaseAll = (): void => {
    timer = undefined
    flush(held.sessions().flatMap((sid) => held.take(sid)))
  }
  const route = (event: AgentEvent): void => {
    const sid = sessionOf(event)
    if (!shown || sid === undefined || sid === shown()) {
      if (sid !== undefined && held.size) release(sid)
      return apply(event)
    }
    if (isDelta(event) || event.type === 'tokens') {
      held.hold(sid, event)
      timer ??= setTimeout(releaseAll, BACKGROUND_FLUSH_MS)
      return
    }
    release(sid)
    apply(event)
  }
  const tick = new MessageChannel()
  tick.port1.onmessage = () => {
    const burst = queued!
    queued = null
    for (const event of burst) isolated(route, event, event.type)
  }
  const take = (event: AgentEvent): void => {
    if (queued) return void queued.push(event)
    queued = []
    tick.port2.postMessage(null)
    route(event)
  }
  return Object.assign(take, { release })
}

interface EventStore {
  getState(): { activeId: string | null; handleEvent(e: AgentEvent): void; handleEvents(events: AgentEvent[]): void }
  subscribe(listener: (s: { activeId: string | null }, prev: { activeId: string | null }) => void): () => void
}

export function intakeEvents(onEvent: (handler: (e: AgentEvent) => void) => () => void, store: EventStore): () => void {
  const intake = eventIntake(
    (e) => store.getState().handleEvent(e),
    () => store.getState().activeId,
    (events) => store.getState().handleEvents(events)
  )
  const offEvents = onEvent(intake)
  const offShown = store.subscribe((s, prev) => {
    if (s.activeId && s.activeId !== prev.activeId) intake.release(s.activeId)
  })
  return () => {
    offEvents()
    offShown()
  }
}
