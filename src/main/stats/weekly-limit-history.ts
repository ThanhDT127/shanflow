// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { EngineLimits, EngineLimitWindow, ExternalEngine, PlanUsageSample } from '@shared/protocol'
import { nextWeeklySamples } from '@shared/weekly-samples'

export interface LimitHistoryStore {
  get(engine: ExternalEngine): PlanUsageSample[]
  save(engine: ExternalEngine, samples: PlanUsageSample[]): void
}

export class WeeklyLimitHistory {
  public constructor(
    private readonly engine: ExternalEngine,
    private readonly store: LimitHistoryStore,
    private readonly weekOf: (limits: EngineLimits) => EngineLimitWindow | undefined,
    private readonly now: () => number = Date.now
  ) {}

  public samples(): PlanUsageSample[] {
    return this.store.get(this.engine)
  }

  public record(limits: EngineLimits): void {
    const week = this.weekOf(limits)
    if (week?.resetsAt === undefined) return
    const known = this.samples()
    const { samples, added } = nextWeeklySamples(known, { utilization: week.usedPercent, resetsAt: week.resetsAt }, this.now())
    if (added || samples.length !== known.length) this.store.save(this.engine, samples)
  }

  public clear(): void {
    if (this.samples().length > 0) this.store.save(this.engine, [])
  }
}
