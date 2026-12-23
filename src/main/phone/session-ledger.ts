// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent, GateAnswer, PermissionRequest, Session, SessionStatus } from '@shared/protocol'
import type { DecidedCard, PhoneSession, SessionNeed } from './wire'

export type CardKind = 'permission' | 'plan' | 'question'

interface Card {
  sessionId: string
  kind: CardKind
  event: AgentEvent
  open: boolean
}

interface Facts {
  statusEvent?: AgentEvent
  status?: SessionStatus
  statusAt?: number
  turnStartedAt?: number
  turn?: AgentEvent
  tokens?: AgentEvent
  queue?: AgentEvent
  steers: Map<string, AgentEvent | null>
  decided: DecidedCard[]
  sent: { clientMsgId: string; at: number }[]
}

const MAX_CARDS = 500
const MAX_DECIDED = 50
const MAX_SENT = 50
const SENT_TTL_MS = 30 * 60_000
const SETTLED = new Set<SessionStatus>(['idle', 'stopped', 'error'])
const EDIT_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit'])

export class SessionLedger {
  private readonly sessions = new Map<string, Facts>()
  private readonly cards = new Map<string, Card>()

  public constructor(
    private readonly now: () => number = Date.now,
    private readonly liveStatus: (sessionId: string) => SessionStatus | undefined = () => undefined
  ) {}

  public observe(e: AgentEvent): void {
    const card = cardOf(e)
    if (card) return this.keepCard(e, card)
    switch (e.type) {
      case 'status':
        this.facts(e.sessionId).statusEvent = e
        if (SETTLED.has(e.status) || e.atRest) this.facts(e.sessionId).steers.clear()
        return this.status(e.sessionId, e.status)
      case 'turn.started':
        return this.turnStarted(e)
      case 'tokens':
        return void (this.facts(e.sessionId).tokens = e)
      case 'queue.state':
        return this.queue(e)
      case 'gate.answered':
        return this.answered(e.requestId, e.answer)
      case 'gate.cancelled':
        return this.close(e.requestId)
      case 'prompt.sent':
        this.sent(e.sessionId, e.clientMsgId)
        return this.steerSent(e)
      case 'queue.injected':
      case 'message.injected':
        return this.steerInjected(e)
      case 'steer.folded':
      case 'steer.returned':
        return void this.facts(e.sessionId).steers.set(e.clientMsgId, null)
      default:
        return
    }
  }

  public openCard(requestId: string): { sessionId: string; kind: CardKind; request?: PermissionRequest } | undefined {
    const c = this.cards.get(requestId)
    if (!c?.open) return undefined
    return { sessionId: c.sessionId, kind: c.kind, ...(c.event.type === 'permission.request' ? { request: c.event.request } : {}) }
  }

  public openState(sessionId: string): AgentEvent[] {
    const f = this.sessions.get(sessionId)
    const out: AgentEvent[] = []
    if (f?.turn) out.push(f.turn)
    if (f?.statusEvent) out.push(f.statusEvent)
    if (f?.tokens) out.push(f.tokens)
    for (const c of this.cards.values()) if (c.open && c.sessionId === sessionId) out.push(c.event)
    if (f?.queue) out.push(f.queue)
    for (const steer of f?.steers.values() ?? []) if (steer) out.push(steer)
    return out
  }

  public withFacts(s: Session): PhoneSession {
    const f = this.sessions.get(s.id)
    return {
      ...s,
      status: this.liveStatus(s.id) ?? s.status,
      ...(f?.statusAt !== undefined ? { statusAt: f.statusAt } : {}),
      ...(f?.turnStartedAt !== undefined ? { turnStartedAt: f.turnStartedAt } : {}),
      ...this.need(s.id)
    }
  }

  private need(sessionId: string): { need?: SessionNeed } {
    const card = [...this.cards.values()].reverse().find((c) => c.open && c.sessionId === sessionId)
    if (!card) return {}
    if (card.kind !== 'permission') return { need: card.kind }
    const r = (card.event as Extract<AgentEvent, { type: 'permission.request' }>).request
    if (r.approvalKind === 'command' || r.approvalKind === 'terminal' || r.toolName === 'Bash') return { need: 'command' }
    return r.approvalKind === 'fileChange' || EDIT_TOOLS.has(r.toolName) ? { need: 'edit' } : {}
  }

  public historyExtras(sessionId: string): { decided: DecidedCard[]; sent: string[] } {
    const f = this.sessions.get(sessionId)
    const fresh = this.now() - SENT_TTL_MS
    return { decided: [...(f?.decided ?? [])], sent: (f?.sent ?? []).filter((s) => s.at >= fresh).map((s) => s.clientMsgId) }
  }

  private facts(sessionId: string): Facts {
    let f = this.sessions.get(sessionId)
    if (!f) this.sessions.set(sessionId, (f = { steers: new Map(), decided: [], sent: [] }))
    return f
  }

  private status(sessionId: string, status: SessionStatus): void {
    const f = this.facts(sessionId)
    if (f.status !== status) f.statusAt = this.now()
    f.status = status
    if (SETTLED.has(status)) {
      delete f.turnStartedAt
      delete f.turn
      delete f.tokens
    } else f.turnStartedAt ??= this.now()
    if (!status.startsWith('awaiting')) for (const c of this.cards.values()) if (c.sessionId === sessionId) c.open = false
  }

  private turnStarted(e: Extract<AgentEvent, { type: 'turn.started' }>): void {
    const f = this.facts(e.sessionId)
    f.turn = e
    delete f.tokens
    f.turnStartedAt ??= this.now()
  }

  private queue(e: Extract<AgentEvent, { type: 'queue.state' }>): void {
    const f = this.facts(e.sessionId)
    if (e.items.length || e.paused || e.held) f.queue = e
    else delete f.queue
  }

  private steerInjected(e: Extract<AgentEvent, { type: 'queue.injected' | 'message.injected' }>): void {
    if (!e.steer || !e.clientMsgId) return
    const { steers } = this.facts(e.sessionId)
    steers.delete(e.clientMsgId)
    steers.set(e.clientMsgId, e)
  }

  private steerSent(e: Extract<AgentEvent, { type: 'prompt.sent' }>): void {
    const { steers, status } = this.facts(e.sessionId)
    if (e.receipt !== 'steered' || steers.has(e.clientMsgId) || (status && SETTLED.has(status))) return
    steers.set(e.clientMsgId, e)
  }

  private keepCard(e: AgentEvent, card: { sessionId: string; requestId: string; kind: CardKind }): void {
    this.cards.delete(card.requestId)
    this.cards.set(card.requestId, { sessionId: card.sessionId, kind: card.kind, event: e, open: true })
    if (this.cards.size <= MAX_CARDS) return
    const closed = [...this.cards].find(([, c]) => !c.open)?.[0]
    this.cards.delete(closed ?? this.cards.keys().next().value!)
  }

  private answered(requestId: string, answer: GateAnswer): void {
    const c = this.cards.get(requestId)
    if (c?.kind !== answer.kind) return
    c.open = false
    if (c.event.type !== 'permission.request') return
    const decided = this.facts(c.sessionId).decided
    decided.push({ request: c.event.request, answer, at: this.now() })
    if (decided.length > MAX_DECIDED) decided.shift()
  }

  private close(requestId: string): void {
    const c = this.cards.get(requestId)
    if (c) c.open = false
  }

  private sent(sessionId: string, clientMsgId: string): void {
    const sent = this.facts(sessionId).sent
    if (sent.some((s) => s.clientMsgId === clientMsgId)) return
    sent.push({ clientMsgId, at: this.now() })
    if (sent.length > MAX_SENT) sent.shift()
  }
}

function cardOf(e: AgentEvent): { sessionId: string; requestId: string; kind: CardKind } | undefined {
  if (e.type === 'permission.request')
    return { sessionId: e.sessionId, requestId: e.request.id, kind: e.request.kind === 'plan' ? 'plan' : 'permission' }
  if (e.type === 'question.asked' && !e.async) return { sessionId: e.sessionId, requestId: e.requestId, kind: 'question' }
  return undefined
}
