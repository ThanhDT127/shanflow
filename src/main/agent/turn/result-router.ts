// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { resolveModelAlias } from '../models'
import { resultCodes, resultErrorText, resultIndicatesApiFailure, resultOnlyReadNotice, type SdkMessage, type SdkResultFrame } from '../messages'
import type { AuthReason, ClaudeRefusal, FailureKind, ModelId } from '@shared/protocol'
import type { StartTurnParams } from '../types'
import { claudeAuthReason, claudeFailure, claudeFailureWords, totalTokensFromModelUsage, type ModelUsageEntry } from '../../transcript'
import type { TurnUsage } from './usage'
import type { ContextMeter } from './context-meter'
import type { GenerationEnd, GenerationTracker } from './generations'
import type { TurnWorkMeter } from './turn-work-meter'

const WORKTREE_REFUSALS: Record<string, string> = {
  worktree_resume_refused: 'Couldn’t return this session to its worktree, so the turn didn’t start.',
  worktree_unverified: 'Couldn’t check this session’s worktree this time, so the turn didn’t start. Send again to retry.'
}

const ACCOUNT_REFUSALS: Record<string, ClaudeRefusal> = {
  consumer_terms_review_in_terminal: 'terms',
  consumer_terms_accept_on_web: 'terms',
  org_signin_ended: 'org-ended'
}

const accountRefusal = (msg: SdkMessage): ClaudeRefusal | undefined =>
  ACCOUNT_REFUSALS[(msg as { startup_failure_reason?: string }).startup_failure_reason ?? '']

function classifyFailure(
  msg: SdkMessage,
  error: string | undefined,
  refused: boolean
): { failure?: FailureKind | undefined; authReason?: AuthReason | undefined } {
  if (error === undefined) return {}
  const account = accountRefusal(msg)
  if (account) return { failure: 'auth', authReason: account }
  const failure = refused ? 'refusal' : claudeFailure(error)
  return failure === 'auth' ? { failure, authReason: claudeAuthReason(error) } : { failure }
}

export type ResultEnd = Exclude<GenerationEnd, 'undelivered'>

export function resultEnd(msg: SdkMessage, stopped: boolean, walled: boolean): { end: ResultEnd; error?: string } {
  if (stopped) return { end: 'stopped' }
  const error = failureText(msg)
  if (error === undefined) return { end: 'normal' }
  return { end: walled ? 'planLimit' : 'failed', error: claudeFailureWords(error) }
}

function failureText(msg: SdkMessage): string | undefined {
  if (accountRefusal(msg)) return resultErrorText(msg) ?? 'Claude Code didn’t start.'
  const refusal = worktreeRefusal(msg)
  if (!refusal && !resultIndicatesApiFailure(msg)) return undefined
  const status = (msg as SdkResultFrame).api_error_status
  return (
    refusal ?? resultErrorText(msg) ?? `The turn failed${typeof status === 'number' ? ` (API error ${status})` : ''}.`
  )
}

function worktreeRefusal(msg: SdkMessage): string | undefined {
  const reason = (msg as { startup_failure_reason?: string }).startup_failure_reason
  const lead = reason ? WORKTREE_REFUSALS[reason] : undefined
  if (!lead) return undefined
  const why = resultErrorText(msg)
  return why ? `${lead} ${why}` : lead
}

export interface ResultDeps {
  emit: StartTurnParams['emit']
  status: StartTurnParams['status']
  sessionId: string
  params: Pick<StartTurnParams, 'fallbackModel'>
  requestedModel: () => ModelId
  usage: TurnUsage
  meter: ContextMeter
  generations: GenerationTracker
}

export class ResultRouter {
  public constructor(
    private readonly deps: ResultDeps,
    private readonly wallRejected: () => boolean,
    private readonly work: TurnWorkMeter
  ) {}

  private refused = false

  public noteRefusal(): void {
    this.refused = true
  }

  private get sessionId(): string {
    return this.deps.sessionId
  }

  public onResult(msg: SdkMessage): void {
    if (resultOnlyReadNotice(msg) && !this.deps.generations.headStopRequested()) return
    const mu = (msg as { modelUsage?: Record<string, ModelUsageEntry> }).modelUsage ?? {}
    const fill = this.deps.meter.resultContext(mu)
    const totalCostUsd = (msg as { total_cost_usd?: number }).total_cost_usd
    this.deps.usage.summary(mu, totalCostUsd)
    const ranModel = this.deps.meter.ranModel()
    const ranOnFallback = this.ranOnFallback(ranModel)
    this.deps.emit({
      type: 'usage',
      sessionId: this.sessionId,
      ...fill,
      ...(totalCostUsd !== undefined && { costUsd: totalCostUsd, tokens: totalTokensFromModelUsage(mu) }),
      coldWriteTokens: this.deps.usage.coldPrefixWrite(),
      ...(ranModel !== undefined ? { ranModel } : {}),
      ...(ranOnFallback ? { ranOnFallback } : {})
    })
    if (this.deps.meter.preciseReadDue(fill.contextTokens ?? 0)) void this.deps.meter.emitContextUsage()
    void this.deps.meter.emitPlanUsage()
    this.closeGeneration(msg, ranOnFallback)
  }

  private closeGeneration(msg: SdkMessage, fallback: boolean): void {
    const g = this.deps.generations
    const { end, error } = resultEnd(msg, g.headStopRequested(), this.wallRejected())
    const refused = this.refused
    this.refused = false
    const { failure, authReason } = classifyFailure(msg, error, refused)
    if (error !== undefined && failure) {
      const wall = end === 'planLimit' ? { planLimit: true as const } : {}
      const prompt = this.work.openingPrompt()
      const anchor = prompt !== undefined ? { checkpointUuid: prompt } : {}
      this.deps.emit({
        type: 'turn.error',
        sessionId: this.sessionId,
        turnId: g.currentTurnId(),
        message: error,
        failure,
        codes: resultCodes(msg),
        ...(authReason && { authReason }),
        ...anchor,
        ...wall
      })
    }
    const work = this.work.take()
    g.complete(end, error, work && { ...work, ...(fallback && { fallback: true as const }) }, authReason)
    this.deps.meter.newGeneration()
    this.deps.usage.newGeneration()
    if (end === 'normal' && !g.hasPendingTurns() && !g.pendingContinue) this.deps.status.turnSettled('idle')
  }

  private ranOnFallback(ranModel: string | undefined): boolean {
    const fallback = this.deps.params.fallbackModel
    if (!fallback || ranModel === undefined) return false
    const fallbackConcrete = resolveModelAlias(fallback)
    if (fallbackConcrete === undefined || ranModel !== fallbackConcrete) return false
    const primaryConcrete = resolveModelAlias(this.deps.requestedModel())
    return primaryConcrete === undefined || ranModel !== primaryConcrete
  }
}
