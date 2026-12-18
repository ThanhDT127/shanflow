// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Api, PlanDecision } from '@shared/protocol'
import { CALLS, fromBase64Url, PHONE_DECISIONS, type CallName, type ErrCode, type HistoryReply, type PushSubscriptionData } from './wire'
import type { SessionLedger } from './session-ledger'

export type PhoneCommand =
  | 'listProjects'
  | 'listSessions'
  | 'listRunning'
  | 'getHistory'
  | 'sendPrompt'
  | 'interrupt'
  | 'answerPermission'
  | 'answerPlanDecision'
  | 'answerQuestion'
  | 'setQueuePaused'

export type PhoneHandlers = {
  [K in PhoneCommand]: (...args: Parameters<Api[K]>) => Awaited<ReturnType<Api[K]>> | Promise<Awaited<ReturnType<Api[K]>>>
}

export interface PhoneCallHost {
  subscribe(sessionId: string): void
  unsubscribe(sessionId: string): void
  forget(): void
  setPush(sub: PushSubscriptionData | null): void
  setAlerts(mode: 'full' | 'plain'): void
}

export class CallError extends Error {
  public constructor(
    public readonly code: ErrCode,
    message: string
  ) {
    super(message)
  }
}

const MAX_ID = 200
const MAX_TEXT = 100_000
const MAX_PAGE = 500
const DEFAULT_PAGE = 200

export class PhoneRouter {
  public constructor(
    private readonly handlers: () => PhoneHandlers,
    private readonly ledger: SessionLedger
  ) {}

  public static known(call: string): call is CallName {
    return (CALLS as readonly string[]).includes(call)
  }

  public async call(call: CallName, args: unknown[], host: PhoneCallHost): Promise<unknown> {
    const h = this.handlers()
    switch (call) {
      case 'listProjects':
        return h.listProjects()
      case 'listSessions':
        return (await h.listSessions()).map((s) => this.ledger.withFacts(s))
      case 'listRunning':
        return h.listRunning()
      case 'history':
        return this.history(id(args, 0), args[1])
      case 'sendPrompt':
        return this.send(args)
      case 'interrupt':
        return h.interrupt(id(args, 0))
      case 'answerPermission':
        return this.answerPermission(id(args, 0), args[1])
      case 'answerPlanDecision':
        return this.answerPlan(id(args, 0), args[1])
      case 'answerQuestion':
        return h.answerQuestion(id(args, 0), answers(args[1]), id(args, 2))
      case 'setQueuePaused':
        return h.setQueuePaused(id(args, 0), args[1] === true)
      default:
        return phoneOnly(call, args, host)
    }
  }

  private async history(sessionId: string, opts: unknown): Promise<HistoryReply> {
    const o = (opts ?? {}) as { before?: unknown; limit?: unknown }
    const limit = typeof o.limit === 'number' && Number.isInteger(o.limit) ? Math.min(Math.max(1, o.limit), MAX_PAGE) : DEFAULT_PAGE
    if (!(await this.handlers().listSessions()).some((s) => s.id === sessionId && !s.archived))
      throw new CallError('not-found', 'no such session')
    const all = (await this.handlers().getHistory(sessionId)).items
    const end = typeof o.before === 'string' ? Math.max(0, all.findIndex((it) => it.id === o.before)) : all.length
    const start = Math.max(0, end - limit)
    return { items: all.slice(start, end), more: start > 0, ...this.ledger.historyExtras(sessionId) }
  }

  private send(args: unknown[]): unknown {
    const [, text, params] = args
    if (typeof text !== 'string' || !text.trim() || text.length > MAX_TEXT) throw new CallError('bad-args', 'text')
    const p = params as { clientMsgId?: unknown; steer?: unknown } | undefined
    if (typeof p?.clientMsgId !== 'string' || !p.clientMsgId || p.clientMsgId.length > MAX_ID) throw new CallError('bad-args', 'clientMsgId')
    return this.handlers().sendPrompt(id(args, 0), text, { clientMsgId: p.clientMsgId, steer: p.steer === true })
  }

  private answerPermission(requestId: string, decision: unknown): unknown {
    const card = this.ledger.openCard(requestId)
    if (!card || card.kind !== 'permission') throw new CallError('not-found', 'already answered')
    if (!(PHONE_DECISIONS as readonly unknown[]).includes(decision)) throw new CallError('bad-args', 'decision')
    if ((decision === 'allow-session' && card.request?.canSession === false) || (decision === 'allow-turn' && card.request?.canTurn === false))
      throw new CallError('bad-args', 'decision')
    return this.handlers().answerPermission(requestId, decision as (typeof PHONE_DECISIONS)[number])
  }

  private answerPlan(requestId: string, decision: unknown): unknown {
    if (this.ledger.openCard(requestId)?.kind !== 'plan') throw new CallError('not-found', 'already answered')
    return this.handlers().answerPlanDecision(requestId, planDecision(decision))
  }
}

function phoneOnly(call: CallName, args: unknown[], host: PhoneCallHost): void {
  switch (call) {
    case 'subscribe':
      return host.subscribe(id(args, 0))
    case 'unsubscribe':
      return host.unsubscribe(id(args, 0))
    case 'forget':
      return host.forget()
    case 'setPush':
      return host.setPush(pushSubscription(args[0]))
    case 'setAlerts':
      if (args[0] !== 'full' && args[0] !== 'plain') throw new CallError('bad-args', 'mode')
      return host.setAlerts(args[0])
    default:
      throw new CallError('unsupported', call)
  }
}

function id(args: unknown[], i: number): string {
  const v = args[i]
  if (typeof v !== 'string' || !v || v.length > MAX_ID) throw new CallError('bad-args', `argument ${i}`)
  return v
}

function answers(v: unknown): string[][] | null {
  if (v === null) return null
  if (Array.isArray(v) && v.every((x) => Array.isArray(x) && x.every((y) => typeof y === 'string' && y.length <= MAX_TEXT)))
    return v as string[][]
  throw new CallError('bad-args', 'answers')
}

function planDecision(v: unknown): PlanDecision {
  const d = v as { kind?: unknown; mode?: unknown } | null
  if (d?.kind === 'keep-planning') return { kind: 'keep-planning' }
  if (d?.kind === 'approve' && (d.mode === 'acceptEdits' || d.mode === 'default')) return { kind: 'approve', mode: d.mode }
  throw new CallError('bad-args', 'decision')
}

function pushSubscription(v: unknown): PushSubscriptionData | null {
  if (v === null) return null
  const s = v as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | undefined
  const p256dh = keyBytes(s?.keys?.p256dh)
  const ok =
    typeof s?.endpoint === 'string' &&
    s.endpoint.startsWith('https://') &&
    s.endpoint.length < 2000 &&
    p256dh?.length === 65 &&
    p256dh[0] === 4 &&
    keyBytes(s.keys?.auth)?.length === 16
  if (!ok) throw new CallError('bad-args', 'subscription')
  return { endpoint: s.endpoint as string, keys: { p256dh: s.keys!.p256dh as string, auth: s.keys!.auth as string } }
}

function keyBytes(v: unknown): Uint8Array | null {
  if (typeof v !== 'string' || v.length > 100) return null
  try {
    return fromBase64Url(v)
  } catch {
    return null
  }
}
