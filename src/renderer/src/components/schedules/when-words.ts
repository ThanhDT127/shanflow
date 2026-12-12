// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { MessageKey } from '@shared/i18n'
import { formatClock } from '@shared/schedule-time'
import { getT } from '../../i18n'

const DAY_MS = 86_400_000
const NEAR_DAYS = 6
const MIN_MS = 60_000
const RELATIVE: Record<number, MessageKey> = { [-1]: 'schedules.when.yesterday', 0: 'schedules.when.today', 1: 'schedules.when.tomorrow' }

const relative = (off: number): string | undefined => {
  const key = RELATIVE[off]
  return key && getT()(key)
}

export const weekdayShort = (ms: number): string => getT().date(ms, { weekday: 'short' })

export const clock = (ms: number): string => {
  const t = getT()
  return t.locale.startsWith('en') ? formatClock(ms) : t.time(ms, { hour: 'numeric', minute: '2-digit' })
}

const startOfDay = (ms: number): number => new Date(ms).setHours(0, 0, 0, 0)

const dayOffset = (ms: number, now: number): number => Math.round((startOfDay(ms) - startOfDay(now)) / DAY_MS)

const PHRASE_LEAD = /^(?:(?:Every|Hourly|Daily|Weekdays|Custom|Once)\b|Mỗi |Một lần)/

export function inLine(summary: string): string {
  return PHRASE_LEAD.test(summary) ? summary[0]!.toLowerCase() + summary.slice(1) : summary
}

export const weekdayClock = (ms: number): string => getT()('schedules.when.dayClock', { day: weekdayShort(ms), time: clock(ms) })

export const dateWords = (ms: number): string => getT().date(ms, { month: 'short', day: 'numeric' })

export function dayWord(ms: number, now: number): string {
  const off = dayOffset(ms, now)
  return relative(off) ?? (Math.abs(off) <= NEAR_DAYS ? weekdayShort(ms) : dateWords(ms))
}

export const dayDateWords = (ms: number, now: number): string =>
  relative(dayOffset(ms, now)) ?? getT().date(ms, { weekday: 'short', month: 'short', day: 'numeric' })

export const dayClock = (ms: number, now: number): string => getT()('schedules.when.dayClock', { day: dayWord(ms, now), time: clock(ms) })

export function dueWords(ms: number, now: number): string {
  if (Math.abs(dayOffset(ms, now)) <= NEAR_DAYS) return dayClock(ms, now)
  return getT()('schedules.when.dayDate', { day: weekdayShort(ms), date: dateWords(ms) })
}

const relDay = (ms: number, now: number): string => relative(dayOffset(ms, now))?.toLowerCase() ?? dayWord(ms, now)

export const echoDay = (ms: number, now: number): string => (dayOffset(ms, now) <= NEAR_DAYS ? relDay(ms, now) : dayDateWords(ms, now))

export const atWords = (ms: number, now: number): string => getT()('schedules.when.dayAt', { day: relDay(ms, now), time: clock(ms) })

export const relClock = (ms: number, now: number): string => getT()('schedules.when.dayClock', { day: relDay(ms, now), time: clock(ms) })

export const nextWords = (ms: number, now: number): string => (dayOffset(ms, now) === 0 ? clock(ms) : relClock(ms, now))

export const nextRunWords = (ms: number, now: number): string => (dayOffset(ms, now) === 0 ? clock(ms) : atWords(ms, now))

export const onceWords = (at: number, now: number): string => getT()('schedules.when.once', { when: atWords(at, now) })

export function durWords(ms: number): string {
  const t = getT()
  const min = Math.max(1, Math.round(ms / MIN_MS))
  const h = Math.floor(min / 60)
  if (!h) return t('schedules.when.durMin', { m: min })
  return min % 60 ? t('schedules.when.durHourMin', { h, m: min % 60 }) : t('schedules.when.durHour', { h })
}

export const firstLine = (text: string): string => text.trim().split('\n')[0]?.trim() ?? ''
