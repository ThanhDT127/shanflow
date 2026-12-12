// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PlanUsageSample } from './protocol'

const MIN_SPACING_MS = 20 * 60_000
const RETENTION_MS = 8 * 86_400_000

export function nextWeeklySamples(
  known: readonly PlanUsageSample[],
  week: { utilization: number; resetsAt: string },
  now: number
): { samples: PlanUsageSample[]; added: boolean } {
  const samples = known.filter((s) => s.at > now - RETENTION_MS)
  const last = samples.at(-1)
  const added =
    !last || last.utilization !== week.utilization || last.resetsAt !== week.resetsAt || now - last.at >= MIN_SPACING_MS
  if (added) samples.push({ at: now, utilization: week.utilization, resetsAt: week.resetsAt })
  return { samples, added }
}
