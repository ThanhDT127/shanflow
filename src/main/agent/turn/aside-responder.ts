// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Query } from '@anthropic-ai/claude-agent-sdk'
import { modelLabelFromRaw, type AsideQuestion } from '@shared/protocol'
import { asideSideQuestion, cleanAside, type SideQuestion } from '../../prompts/aside'
import type { AsideAnswer, AsideBusy, AsideUsage } from '../types'
import { logger } from '../../platform/logger'
import { sdkErrorCode } from '../sdk-error-code'

const tlog = logger('agent/turn')

const BUSY_CODE = 'side_question_busy'

interface SideQuestionHandle {
  askSideQuestion?(
    q: string,
    opts: { history: SideQuestion['history']; signal: AbortSignal }
  ): Promise<{ response: string; synthetic: boolean } | null>
  usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET?(opts: { skipBehaviors: boolean }): Promise<{
    session: { model_usage: Record<string, AsideUsageSlice> }
  }>
}

export interface AsideResponderDeps {
  sessionId: string
  getHandle: () => Query | undefined
  isBusy: () => boolean
  busyRetry?: { everyMs: number; maxMs: number } | undefined
}

const BUSY_RETRY = { everyMs: 500, maxMs: 60_000 }

export class AsideResponder {
  private asking = 0
  private started = 0

  public constructor(private readonly deps: AsideResponderDeps) {}

  public async ask(ask: AsideQuestion, signal: AbortSignal): Promise<AsideAnswer | AsideBusy | null> {
    const { everyMs, maxMs } = this.deps.busyRetry ?? BUSY_RETRY
    const deadline = Date.now() + maxMs
    for (;;) {
      const answer = await this.askOnce(ask, signal)
      if (!answer || !('busy' in answer) || Date.now() >= deadline) return answer
      await new Promise((r) => setTimeout(r, everyMs))
      if (signal.aborted) return null
    }
  }

  private async askOnce(ask: AsideQuestion, signal: AbortSignal): Promise<AsideAnswer | AsideBusy | null> {
    const h = this.deps.getHandle() as unknown as SideQuestionHandle | undefined
    if (!h) return null
    if (!h.askSideQuestion) {
      tlog.error(`[${this.deps.sessionId.slice(0, 8)}] SDK handle has no askSideQuestion — asides are down`)
      return null
    }
    const alone = this.asking++ === 0
    try {
      return await this.answer(h, ask, signal, alone)
    } catch (e) {
      if (signal.aborted) return null
      if ((e as { errorCode?: unknown } | null)?.errorCode === BUSY_CODE) return { busy: true }
      const message = e instanceof Error ? e.message : String(e)
      tlog.warn(`[${this.deps.sessionId.slice(0, 8)}] askSideQuestion failed (${sdkErrorCode(e)})`, message)
      return null
    } finally {
      this.asking--
    }
  }

  private async answer(h: SideQuestionHandle, ask: AsideQuestion, signal: AbortSignal, alone: boolean): Promise<AsideAnswer | null> {
    const mine = ++this.started
    const { question, history } = asideSideQuestion(ask, 'native')
    const t0 = Date.now()
    const before = alone ? await this.usageSnapshot(h) : null
    const r = await h.askSideQuestion?.(question, { history, signal })
    const text = r?.response ? cleanAside(r.response) : null
    if (!text) return null
    tlog.info(`[${this.deps.sessionId.slice(0, 8)}] /btw side-question answered in-process (warm) in ${Date.now() - t0} ms`)
    const usage = await this.spendSince(h, before, mine)
    return { text, tokens: usage?.cacheWrite ?? 0, ...(usage ? { usage } : {}) }
  }

  private async spendSince(h: SideQuestionHandle, before: Record<string, AsideUsageSlice> | null, mine: number): Promise<AsideUsage | undefined> {
    if (!before || this.started !== mine) return undefined
    const after = await this.usageSnapshot(h)
    return after && this.started === mine ? asideSpend(before, after) : undefined
  }

  private async usageSnapshot(h: SideQuestionHandle): Promise<Record<string, AsideUsageSlice> | null> {
    if (this.deps.isBusy()) return null
    const getUsage = h.usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET
    if (!getUsage) return null
    try {
      return (await getUsage.call(h, { skipBehaviors: true })).session.model_usage
    } catch {
      return null
    }
  }
}

export interface AsideUsageSlice {
  inputTokens?: number
  outputTokens?: number
  cacheReadInputTokens?: number
  cacheCreationInputTokens: number
}

export function asideSpend(before: Record<string, AsideUsageSlice>, after: Record<string, AsideUsageSlice>): AsideUsage {
  const spend: AsideUsage = { inputTotal: 0, cacheRead: 0, cacheWrite: 0, output: 0 }
  let most = 0
  for (const [model, a] of Object.entries(after)) {
    const b = before[model]
    const grew = (k: keyof AsideUsageSlice): number => Math.max(0, (a[k] ?? 0) - (b?.[k] ?? 0))
    const [read, write, output] = [grew('cacheReadInputTokens'), grew('cacheCreationInputTokens'), grew('outputTokens')]
    const input = grew('inputTokens') + read + write
    spend.inputTotal += input
    spend.cacheRead += read
    spend.cacheWrite += write
    spend.output += output
    if (input + output > most) [most, spend.model] = [input + output, modelLabelFromRaw(model)]
  }
  return spend
}
