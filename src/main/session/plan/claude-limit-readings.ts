// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { NearLimitWarning, PlanUsage } from '@shared/protocol'
import { planWindows, type PlanWindow } from '@shared/plan-windows'
import type { PlanAccount } from '../../ports/near-limit-ledger'
import { logger } from '../../platform/logger'
import { resetIso } from './near-limit-walls'
import type { LimitReading, LimitReadingBatch, PlanWall } from './limit-reading'

const nlog = logger('near-limit')

const WALL_WINDOWS: ReadonlySet<string> = new Set(['five_hour', 'seven_day', 'seven_day_opus', 'seven_day_sonnet'])

function readingOf(w: PlanWindow, account: PlanAccount): LimitReading {
  const verified = w.modelLabel === undefined ? account.extraUsage : undefined
  return {
    windowId: w.windowId,
    ...(w.modelLabel !== undefined ? { modelLabel: w.modelLabel } : {}),
    usedPercent: w.bucket.utilization,
    resetsAt: w.bucket.resetsAt,
    pastLimit: verified === undefined ? 'unknown' : verified ? 'billing' : 'stops',
    ...(account.readAt !== undefined ? { readAt: account.readAt } : {})
  }
}

export function claudeBatch(usage: PlanUsage, account: PlanAccount): LimitReadingBatch {
  return { engine: 'claude', plan: account.plan, readings: planWindows(usage).map((w) => readingOf(w, account)) }
}

export function claudeWall(
  limitType: string | undefined,
  resetsAt: number | undefined,
  latest: readonly LimitReading[],
  standing: readonly NearLimitWarning[]
): PlanWall {
  if (limitType === undefined) return { engine: 'claude', windowIds: 'unresolved', resetsAt }
  if (limitType === 'overage') {
    const read = latest.length > 0 ? latest : standing.filter((w) => w.engine === 'claude').map(readingOfWarning)
    return { engine: 'claude', windowIds: read.filter(billsPastIt).map((r) => r.windowId) }
  }
  const at = resetIso(resetsAt)
  if (WALL_WINDOWS.has(limitType))
    return { engine: 'claude', windowIds: [limitType], resetsAt, unwarned: at ? [{ windowId: limitType, usedPercent: 100, resetsAt: at, pastLimit: 'unknown' }] : [] }
  nlog.info(`wall type=${limitType} resets=${at || '?'} → not mapped`)
  return { engine: 'claude', windowIds: 'unresolved', resetsAt }
}

const billsPastIt = (r: LimitReading): boolean => r.modelLabel === undefined && r.pastLimit === 'billing'

const readingOfWarning = (w: NearLimitWarning): LimitReading => ({
  windowId: w.windowId,
  modelLabel: w.modelLabel,
  usedPercent: w.used,
  resetsAt: w.resetsAt,
  pastLimit: w.pastLimit
})
