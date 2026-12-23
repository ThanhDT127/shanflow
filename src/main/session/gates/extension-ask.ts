// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { randomUUID } from 'crypto'
import type { AgentEvent, ExtensionAskAbout, ExtensionAskOutcome, ExtensionAskPress } from '@shared/protocol'
import type { ExtensionAskReply, UsageCounter } from '../../ports'
import type { StatusFacts } from '../status/status-authority'
import { PendingGate, type GateDeadlines } from './pending-gate'

export const EXTENSION_ASK = 'connect your browser'

export interface ExtensionAskDeps {
  emit: (event: AgentEvent) => void
  status: Pick<StatusFacts, 'gateOpened' | 'gateSettled'>
  usage: UsageCounter | undefined
  onSettled: (sessionId: string, requestId: string) => void
  deadlines?: GateDeadlines | undefined
}

export class ExtensionAskGate {
  private readonly gate: PendingGate<ExtensionAskOutcome, ExtensionAskAbout | undefined>
  private readonly inApp = new Set<string>()

  public constructor(private readonly deps: ExtensionAskDeps) {
    this.gate = new PendingGate<ExtensionAskOutcome, ExtensionAskAbout | undefined>(deps.emit, 'dismissed', {
      deadlines: deps.deadlines,
      onExpire: (p, requestId) => this.gone(p.sessionId, requestId)
    })
  }

  public ask(sessionId: string, signal: AbortSignal, about?: ExtensionAskAbout): Promise<ExtensionAskReply> {
    if (this.inApp.has(sessionId)) return Promise.resolve('in-app-already')
    if (signal.aborted) return Promise.resolve('dismissed')
    const requestId = randomUUID()
    return new Promise((resolve) => {
      if (!this.gate.register(requestId, { resolve, sessionId, meta: about })) return
      this.deps.emit({ type: 'extension.asked', sessionId, requestId, ...(about && { about }) })
      this.deps.status.gateOpened(sessionId, requestId, 'question', EXTENSION_ASK)
      if (!about) this.deps.usage?.count('extensionHint.shown')
      this.gate.dismissOnAbort(signal, requestId, 'dismissed', (p) => this.gone(p.sessionId, requestId))
    })
  }

  public press(requestId: string, press: ExtensionAskPress): void {
    const sessionId = this.gate.sessionOf(requestId)
    if (!sessionId) return
    if (typeof press === 'object') return this.closeAll(sessionId, press)
    if (!this.gate.metaOf(requestId)) this.deps.usage?.count('extensionHint.answered', { answer: press === 'in-app' ? 'in_app' : press })
    if (press !== 'in-app') return
    this.inApp.add(sessionId)
    this.closeAll(sessionId, 'in-app')
  }

  public connected(ready: (sessionId: string) => boolean): void {
    for (const sessionId of this.gate.sessionIds()) if (ready(sessionId)) this.closeAll(sessionId, 'connected')
  }

  public dismiss(sessionId: string): void {
    this.closeAll(sessionId, 'dismissed')
  }

  public has(sessionId: string): boolean {
    return this.gate.has(sessionId)
  }

  public forget(sessionId: string): void {
    this.inApp.delete(sessionId)
  }

  public cancel(sessionId: string): void {
    this.gate.cancel(sessionId, (_p, requestId) => this.gone(sessionId, requestId))
  }

  private gone(sessionId: string, requestId: string): void {
    this.deps.status.gateSettled(sessionId, requestId)
    this.deps.emit({ type: 'extension.closed', sessionId, requestId, outcome: 'dismissed' })
  }

  private closeAll(sessionId: string, outcome: ExtensionAskOutcome): void {
    for (const { requestId } of this.gate.openFor(sessionId)) {
      const p = this.gate.take(requestId)!
      this.deps.status.gateSettled(sessionId, requestId)
      this.deps.emit({ type: 'extension.closed', sessionId, requestId, outcome })
      p.resolve(outcome)
      this.deps.onSettled(sessionId, requestId)
    }
  }
}
