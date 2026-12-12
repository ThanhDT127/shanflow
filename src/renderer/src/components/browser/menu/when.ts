// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { getT } from '../../../i18n'
const DAY_MS = 86_400_000

function dayStart(at: number): number {
  const d = new Date(at)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

function daysAgo(at: number, now: number): number {
  return Math.round((dayStart(now) - dayStart(at)) / DAY_MS)
}

export function timeLabel(at: number): string {
  return getT().time(at, { hour: 'numeric', minute: '2-digit' })
}

function dateLabel(at: number): string {
  return getT().date(at, { weekday: 'short', month: 'short', day: 'numeric' })
}

export function dayLabel(at: number, now: number): string {
  const days = daysAgo(at, now)
  return days === 0 ? getT()('files.when.today') : days === 1 ? getT()('files.when.yesterday') : dateLabel(at)
}

export function whenLabel(at: number, now: number): string {
  if (now - at < 60_000) return getT()('files.when.justNow')
  const days = daysAgo(at, now)
  return days === 0 ? timeLabel(at) : days === 1 ? getT()('files.when.yesterday') : dateLabel(at)
}
