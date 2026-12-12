// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { EngineLimits, ExternalEngine, PlanUsageSample } from '@shared/protocol'
import { nextWeeklySamples } from '@shared/weekly-samples'
import { CODEX_LIMIT_ID } from './rate-limit-windows'

export interface LimitHistoryStore {
  get(engine: ExternalEngine): PlanUsageSample[]
  save(engine: ExternalEngine, samples: PlanUsageSample[]): void
}

const WEEK_MINS = 10_080
const PLAN_WEEK_ID = `codex:${CODEX_LIMIT_ID}:${WEEK_MINS}`

export class CodexLimitHistory {
  public constructor(
    private readonly store: LimitHistoryStore,
    private readonly now: () => number = Date.now
  ) {}

  public samples(): PlanUsageSample[] {
    return this.store.get('codex')
  }

  public record(limits: EngineLimits): void {
    const week = limits.windows.find((w) => w.id === PLAN_WEEK_ID)
    if (week?.resetsAt === undefined) return
    const known = this.samples()
    const { samples, added } = nextWeeklySamples(known, { utilization: week.usedPercent, resetsAt: week.resetsAt }, this.now())
    if (added || samples.length !== known.length) this.store.save('codex', samples)
  }

  public clear(): void {
    if (this.samples().length > 0) this.store.save('codex', [])
  }
}
