// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PlanUsage, PlanUsageBucket } from './protocol'

export const FIVE_HOUR_WINDOW = 'five_hour'
export const WEEKLY_WINDOW = 'seven_day'

export interface PlanWindow {
  windowId: string
  modelLabel?: string
  bucket: PlanUsageBucket
}

export function planWindows(usage: PlanUsage): PlanWindow[] {
  const accountWide: Array<[string, PlanUsageBucket | null]> = [[FIVE_HOUR_WINDOW, usage.fiveHour], [WEEKLY_WINDOW, usage.sevenDay]]
  const perModel = [
    ...(usage.sevenDayOpus ? [{ label: 'Opus', ...usage.sevenDayOpus }] : []),
    ...(usage.sevenDaySonnet ? [{ label: 'Sonnet', ...usage.sevenDaySonnet }] : []),
    ...(usage.modelScoped ?? [])
  ]
  const byModel = new Map<string, PlanWindow>()
  for (const { label, ...bucket } of perModel) {
    const windowId = `${WEEKLY_WINDOW}_${label.toLowerCase()}`
    byModel.set(windowId, { windowId, modelLabel: label, bucket })
  }
  const windows = accountWide.flatMap(([windowId, bucket]) => (bucket ? [{ windowId, bucket }] : []))
  return [...windows, ...byModel.values()]
}
