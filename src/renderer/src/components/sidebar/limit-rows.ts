// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { getT } from '../../i18n'
import type { EngineLimits, EngineLimitWindow, PlanUsage } from '@shared/protocol'
import { FIVE_HOUR_WINDOW, planWindows } from '@shared/plan-windows'
import { relTime } from '../lib/rel-time'

export interface LimitRow {
  label: string
  pct: number
  reset?: string | undefined
  hot: boolean
}

const WARN_PCT = 80
const MS_PER_MIN = 60_000
const MINS_PER_HOUR = 60
const MINS_PER_DAY = 1440
const STALE_MS = 10 * 60_000

const resetMs = (w: EngineLimitWindow): number =>
  w.resetsAt === undefined ? Number.POSITIVE_INFINITY : Date.parse(w.resetsAt)

const isLive = (w: EngineLimitWindow, nowMs: number): boolean => resetMs(w) > nowMs

export function resetShort(iso: string, nowMs: number): string {
  const ms = Date.parse(iso) - nowMs
  if (!Number.isFinite(ms) || ms <= 0) return 'now'
  const mins = Math.max(1, Math.round(ms / MS_PER_MIN))
  const t = getT()
  if (mins >= MINS_PER_DAY) return t('chrome.time.days', { n: Math.round(mins / MINS_PER_DAY) })
  if (mins >= MINS_PER_HOUR) return t('chrome.time.hours', { n: Math.round(mins / MINS_PER_HOUR) })
  return t('chrome.time.minutes', { n: mins })
}

export function limitRows(limits: EngineLimits | null | undefined, nowMs: number): LimitRow[] {
  return (limits?.windows ?? [])
    .filter((w) => isLive(w, nowMs))
    .map((w) => {
      const pct = Math.min(100, Math.max(0, Math.round(w.usedPercent)))
      const reset = w.resetsAt === undefined ? undefined : resetShort(w.resetsAt, nowMs)
      return { label: w.label, pct, ...(reset !== undefined && { reset }), hot: pct >= WARN_PCT }
    })
}

export function planRows(plan: PlanUsage, nowMs: number): LimitRow[] {
  const t = getT()
  return planWindows(plan).map((w) => {
    const label =
      w.modelLabel !== undefined
        ? t('chrome.limits.weeklyModel', { model: w.modelLabel })
        : t(w.windowId === FIVE_HOUR_WINDOW ? 'chrome.limits.fiveHour' : 'chrome.limits.weeklyAll')
    const pct = Math.min(100, Math.round(w.bucket.utilization))
    return { label, pct, reset: resetShort(w.bucket.resetsAt, nowMs), hot: pct >= WARN_PCT }
  })
}

export function reachedNote(limits: EngineLimits | null | undefined, nowMs: number): string | undefined {
  if (!limits?.reached) return undefined
  const resting = limits.windows.reduce<EngineLimitWindow | undefined>(
    (top, w) =>
      !top || w.usedPercent > top.usedPercent || (w.usedPercent === top.usedPercent && resetMs(w) > resetMs(top))
        ? w
        : top,
    undefined
  )
  if (!resting || !isLive(resting, nowMs)) return undefined
  return resting.resetsAt === undefined
    ? getT()('chrome.limits.reached')
    : getT()('chrome.limits.reachedResets', { reset: resetShort(resting.resetsAt, nowMs) })
}

export const resetsText = (reset: string): string =>
  reset === 'now' ? getT()('chrome.limits.resetting') : getT()('chrome.limits.resets', { reset })

export const rowTitle = (r: LimitRow): string => r.label

export function tightest(rows: readonly LimitRow[]): LimitRow {
  return rows.reduce((top, r) => (r.pct > top.pct ? r : top))
}

export function nextResetAt(limits: EngineLimits | null | undefined, nowMs: number): number | undefined {
  const upcoming = (limits?.windows ?? []).map(resetMs).filter((ms) => ms > nowMs && Number.isFinite(ms))
  return upcoming.length > 0 ? Math.min(...upcoming) : undefined
}

export function readingAge(readAt: number | undefined, nowMs: number): string | undefined {
  return readAt !== undefined && nowMs - readAt > STALE_MS ? `as of ${relTime(readAt, nowMs)} ago` : undefined
}
