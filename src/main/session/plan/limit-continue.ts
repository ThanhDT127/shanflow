// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { randomUUID } from 'crypto'
import type { AgentEvent, HistoryItem, Session } from '@shared/protocol'
import { isClaudeSession } from '@shared/engines'
import type { SessionStore } from '../../ports'
import type { TurnFacts } from '../turn/turn-ends'
import { logger } from '../../platform/logger'
import { latestStop } from './limit-continue-stops'

const log = logger('limit-continue')

export const CONTINUE_PROMPT = 'Continue'
export const CONTINUE_AFTER_RESET_MS = 60_000
export const CONTINUE_TICK_MS = 30_000

export interface LimitContinueHost {
  sessions: Pick<SessionStore, 'getSession' | 'upsertSession' | 'listAllSessions'>
  enabled(): boolean
  claudeOnKey(): boolean
  resetAt(session: Session, facts: TurnFacts): Promise<number | undefined>
  history(sessionId: string): Promise<HistoryItem[]>
  isRunning(sessionId: string): boolean
  send(sessionId: string, text: string, clientMsgId: string): Promise<void>
  emit(event: AgentEvent): void
}

export class LimitContinue {
  private readonly waits = new Map<string, number>()
  private readonly gens = new Map<string, number>()
  private ticker: ReturnType<typeof setInterval> | undefined

  public constructor(
    private readonly host: LimitContinueHost,
    private readonly now: () => number = () => Date.now()
  ) {
    for (const s of host.sessions.listAllSessions()) {
      if (s.limitResetsAt === undefined) continue
      if (s.limitResetsAt > now()) this.arm(s.id, s.limitResetsAt)
      else this.store(s, undefined)
    }
  }

  public async onTurnEnded(sessionId: string, facts: TurnFacts): Promise<void> {
    if (!facts.walled) return this.drop(sessionId)
    const session = this.host.sessions.getSession(sessionId)
    if (!session) return
    const gen = this.bump(sessionId)
    const resetsAt = await this.host.resetAt(session, facts).catch(() => undefined)
    if ((isClaudeSession(session) && this.host.claudeOnKey()) || resetsAt === undefined || resetsAt <= this.now() || this.gens.get(sessionId) !== gen) return
    this.store(session, resetsAt)
    this.arm(sessionId, resetsAt)
  }

  public drop(sessionId: string): void {
    this.bump(sessionId)
    this.waits.delete(sessionId)
    this.clearReset(sessionId)
  }

  public dropClaude(): void {
    for (const id of [...this.waits.keys()]) {
      const session = this.host.sessions.getSession(id)
      if (session && isClaudeSession(session)) this.drop(id)
    }
  }

  public forget(sessionId: string): void {
    this.waits.delete(sessionId)
    this.gens.delete(sessionId)
  }

  public dispose(): void {
    clearInterval(this.ticker)
    this.ticker = undefined
  }

  private arm(sessionId: string, resetsAt: number): void {
    this.waits.set(sessionId, resetsAt)
    if (this.ticker) return
    this.ticker = setInterval(() => this.tick(), CONTINUE_TICK_MS)
    this.ticker.unref?.()
  }

  private tick(): void {
    for (const [id, resetsAt] of this.waits) {
      if (this.now() >= resetsAt) this.clearReset(id)
      if (this.now() < resetsAt + CONTINUE_AFTER_RESET_MS) continue
      this.fire(id).catch((e: unknown) => log.warn(`[${id.slice(0, 8)}] auto-continue failed: ${String(e)}`))
    }
    if (this.waits.size === 0) this.dispose()
  }

  private async fire(sessionId: string): Promise<void> {
    this.drop(sessionId)
    const gen = this.gens.get(sessionId)
    if (!this.host.enabled() || this.host.isRunning(sessionId)) return
    if (!this.host.sessions.getSession(sessionId)) return
    const stop = latestStop(await this.host.history(sessionId))
    if (!stop || this.gens.get(sessionId) !== gen || this.host.isRunning(sessionId)) return
    const at = this.now()
    const clientMsgId = randomUUID()
    log.info(`[${sessionId.slice(0, 8)}] the plan limit reset: sending ${CONTINUE_PROMPT}`)
    await this.host.send(sessionId, CONTINUE_PROMPT, clientMsgId)
    const session = this.host.sessions.getSession(sessionId)
    if (session && stop.id !== undefined) {
      session.autoContinued = { ...session.autoContinued, [stop.id]: at }
      this.host.sessions.upsertSession(session)
    }
    this.host.emit({ type: 'limit.autoContinued', sessionId, at, clientMsgId, text: CONTINUE_PROMPT })
  }

  private bump(sessionId: string): number {
    const gen = (this.gens.get(sessionId) ?? 0) + 1
    this.gens.set(sessionId, gen)
    return gen
  }

  private clearReset(sessionId: string): void {
    const session = this.host.sessions.getSession(sessionId)
    if (session?.limitResetsAt !== undefined) this.store(session, undefined)
  }

  private store(session: Session, resetsAt: number | undefined): void {
    if (resetsAt === undefined) delete session.limitResetsAt
    else session.limitResetsAt = resetsAt
    this.host.sessions.upsertSession(session)
    this.host.emit({ type: 'sessions.refreshed' })
  }
}
