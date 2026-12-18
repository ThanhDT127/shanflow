// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { ASK_TEXT_MAX, type AgentEvent, type QuitAnswer, type StarAskStep } from '@shared/protocol'
import type { UsageCounter } from '../ports'

const DAY_MS = 24 * 60 * 60 * 1000

export const ASK_POLICY = {
  starTurns: 30,
  starDays: 3,
  quitWindowMs: 7 * DAY_MS,
  quitTurns: 5
} as const

export interface AskState {
  firstSeen: number
  turnsSent: number
  goodTurns: number
  goodDays: string[]
  starAsked?: true
  quitAsked?: true
}

export interface AskStore {
  load(): AskState | undefined
  save(state: AskState): void
}

export function feedbackBody(answer: QuitAnswer, meta: { appVersion: string; platform: NodeJS.Platform }): Record<string, string> {
  const os = meta.platform === 'darwin' ? 'mac' : meta.platform === 'win32' ? 'windows' : undefined
  const plain = /^\d+\.\d+\.\d+$/.test(meta.appVersion)
  return { source: 'quit', ...answer, ...(plain ? { version: meta.appVersion } : {}), ...(os ? { os } : {}) }
}

export type QuitAnswerSender = (answer: QuitAnswer) => Promise<void>

const localDay = (ms: number): string => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

export interface GrowthAskDeps {
  store: AskStore
  usage: UsageCounter
  send: QuitAnswerSender
  enabled: boolean
  existingInstall(): boolean
  now?: () => number
}

export class GrowthAsks {
  private readonly state: AskState
  private readonly now: () => number
  private readonly spoiled = new Set<string>()
  private sending: Promise<void> | undefined

  public constructor(private readonly deps: GrowthAskDeps) {
    this.now = deps.now ?? Date.now
    this.state = deps.store.load() ?? {
      firstSeen: this.now(),
      turnsSent: 0,
      goodTurns: 0,
      goodDays: [],
      ...(deps.existingInstall() ? { quitAsked: true as const } : {})
    }
  }

  public turnSent(): void {
    if (this.state.quitAsked || this.pastQuitWindow()) return
    this.state.turnsSent++
    this.save()
  }

  public tap(e: AgentEvent): string | undefined {
    if (e.type === 'turn.started') this.spoiled.delete(e.sessionId)
    if (e.type === 'turn.error' || e.type === 'turn.interrupted') this.spoiled.add(e.sessionId)
    if (e.type !== 'turn.completed' || e.willContinue || this.spoiled.delete(e.sessionId)) return undefined
    if (this.state.starAsked) return undefined
    this.goodTurn()
    return this.starDue() ? e.sessionId : undefined
  }

  public starAsk(step: StarAskStep): void {
    if (step === 'shown') {
      if (this.state.starAsked) return
      this.state.starAsked = true
      this.save()
      this.deps.usage.count('starAsk.shown')
    } else this.deps.usage.count('starAsk.answered', { button: step })
  }

  public quitAskDue(): boolean {
    const { quitAsked, turnsSent } = this.state
    if (!this.deps.enabled || quitAsked || this.pastQuitWindow() || turnsSent >= ASK_POLICY.quitTurns) return false
    this.state.quitAsked = true
    this.save()
    this.deps.usage.count('quitAsk.shown')
    return true
  }

  public answerQuit(answer: QuitAnswer | null): void {
    this.deps.usage.count('quitAsk.answered', { button: answer ? 'send' : 'skip' })
    if (!answer) return
    const text = answer.text?.trim().slice(0, ASK_TEXT_MAX)
    this.sending = this.deps.send({ choice: answer.choice, ...(text ? { text } : {}) })
  }

  public pendingSend(): Promise<void> | undefined {
    return this.sending
  }

  private starDue(): boolean {
    const { goodTurns, goodDays } = this.state
    return this.deps.enabled && goodTurns >= ASK_POLICY.starTurns && goodDays.length >= ASK_POLICY.starDays
  }

  private goodTurn(): void {
    const day = localDay(this.now())
    const days = this.state.goodDays
    if (days.length < ASK_POLICY.starDays && !days.includes(day)) days.push(day)
    this.state.goodTurns++
    this.save()
  }

  private pastQuitWindow(): boolean {
    return this.now() - this.state.firstSeen >= ASK_POLICY.quitWindowMs
  }

  private save(): void {
    this.deps.store.save(this.state)
  }
}

export function countingTurnsSent(usage: UsageCounter, asks: Pick<GrowthAsks, 'turnSent'>): UsageCounter {
  return {
    count: (metric, dims) => {
      if (metric === 'turn.sent') asks.turnSent()
      usage.count(metric, dims)
    },
    peak: (metric, value) => usage.peak(metric, value),
    sample: (metric, ms) => usage.sample(metric, ms)
  }
}
