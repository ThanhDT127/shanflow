// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent, SessionStatus } from '@shared/protocol'

export type WaitingKind = 'permission' | 'question' | 'stopped'

export interface AlertPayload {
  host: string
  sessionId: string
  kind: 'waiting' | 'done'
  waiting?: WaitingKind
  title?: string
  hostName?: string
}

export type AlertFact = Pick<AlertPayload, 'sessionId' | 'kind' | 'waiting'>

const MAX_TITLE = 100
const MAX_HOST_NAME = 64

export function alertPayload(host: string, a: AlertFact, full: { title?: string | undefined; hostName: string } | null): AlertPayload {
  if (!full) return { host, ...a }
  return { host, ...a, ...(full.title ? { title: clip(full.title, MAX_TITLE) } : {}), hostName: clip(full.hostName, MAX_HOST_NAME) }
}

const clip = (s: string, n: number): string => [...s].slice(0, n).join('')

const WAITING: Partial<Record<SessionStatus, WaitingKind>> = {
  'awaiting-permission': 'permission',
  'awaiting-input': 'question',
  stopped: 'stopped'
}

export class AlertPolicy {
  private readonly last = new Map<string, SessionStatus>()

  public alertFor(e: AgentEvent): AlertFact | null {
    if (e.type !== 'status') return null
    const before = this.last.get(e.sessionId)
    this.last.set(e.sessionId, e.status)
    if (before === e.status) return null
    const waiting = WAITING[e.status]
    if (waiting) return { sessionId: e.sessionId, kind: 'waiting', waiting }
    const ran = before === 'running' || before === 'awaiting-permission' || before === 'awaiting-input'
    return e.status === 'idle' && ran ? { sessionId: e.sessionId, kind: 'done' } : null
  }
}
