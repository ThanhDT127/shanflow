// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent } from '@shared/protocol'
import { logger } from '../platform/logger'
import type { WarmFacts } from '../ports'
import { canonicalPaths } from './options'
import { ThreadOpener, type FreshWarm, type OpenerDeps, type WarmedThreads } from './thread-open'
import type { StartHost } from './turn-request'

const log = logger('codex/warm')

const WARM_HOST: StartHost = { stopped: () => false, ended: () => false, bind: () => undefined }

interface Warm {
  opening: Promise<void>
  pending: boolean
  fresh?: string | undefined
  events: AgentEvent[]
}

export class ThreadWarmer implements WarmedThreads {
  private readonly warms = new Map<string, Warm>()

  public constructor(
    private readonly deps: OpenerDeps,
    private readonly forget: (threadId: string) => void
  ) {}

  public warm(facts: WarmFacts): void {
    const was = this.warms.get(facts.sessionId)
    if (was && (was.pending || was.fresh !== undefined)) return
    const warm: Warm = { opening: Promise.resolve(), pending: true, events: [] }
    this.warms.set(facts.sessionId, warm)
    warm.opening = this.open(canonicalPaths(facts), warm)
      .catch((err: unknown) => log.info(`[${facts.sessionId.slice(0, 8)}] warm failed: ${err instanceof Error ? err.message : String(err)}`))
      .finally(() => {
        warm.pending = false
        if (warm.fresh === undefined && this.warms.get(facts.sessionId) === warm) this.warms.delete(facts.sessionId)
      })
  }

  public settled(sessionId: string): Promise<void> {
    return this.warms.get(sessionId)?.opening ?? Promise.resolve()
  }

  public takeFresh(sessionId: string): FreshWarm | undefined {
    const warm = this.warms.get(sessionId)
    if (warm?.fresh === undefined) return undefined
    this.warms.delete(sessionId)
    return { threadId: warm.fresh, events: warm.events }
  }

  public drop(sessionId: string): void {
    const warm = this.warms.get(sessionId)
    this.warms.delete(sessionId)
    if (warm?.fresh !== undefined) this.unload(warm.fresh)
  }

  private async open(facts: WarmFacts, warm: Warm): Promise<void> {
    const params = { ...facts, prompt: '', emit: (e: AgentEvent) => void warm.events.push(e), onAgentSessionId: () => undefined }
    const opener = new ThreadOpener(this.deps, params)
    const ready = await opener.ready(WARM_HOST)
    if (!ready) return
    this.deps.loaded.mark(ready.threadId, ready.handle.generation, opener.shape(ready.handle))
    if (facts.resume !== undefined) return
    if (this.warms.get(facts.sessionId) !== warm) return this.unload(ready.threadId)
    warm.fresh = ready.threadId
  }

  private unload(threadId: string): void {
    this.forget(threadId)
    this.deps
      .server()
      .then((handle) => handle.rpc.request('thread/unsubscribe', { threadId }))
      .catch((err: unknown) => log.warn(`thread/unsubscribe ${threadId} failed: ${err instanceof Error ? err.message : String(err)}`))
  }
}
