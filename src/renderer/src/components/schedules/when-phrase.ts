// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ScheduleWhen } from '@shared/protocol'
import { describeWhen, LAST_DAY, presetOf, weeklyOf } from '@shared/schedule-time'
import { getT } from '../../i18n'
import { clock, weekdayShort } from './when-words'

const MIN_PER_HOUR = 60
const MIN_PER_DAY = 1440
const WEEKDAY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const SUNDAY = new Date(2024, 0, 7).getTime()
const DAY_MS = 86_400_000

const at = (hour: number, minute: number): string => clock(new Date(2000, 0, 1, hour, minute).getTime())
const shortDays = (days: number[]): string => days.map((d) => weekdayShort(SUNDAY + d * DAY_MS)).join(', ')

function interval(minutes: number): string {
  const t = getT()
  if (minutes % MIN_PER_DAY === 0) return t('schedules.every.days', { n: minutes / MIN_PER_DAY })
  if (minutes % MIN_PER_HOUR === 0) return t('schedules.every.hours', { n: minutes / MIN_PER_HOUR })
  return t('schedules.every.min', { n: minutes })
}

export function whenPhrase(when: ScheduleWhen): string {
  const t = getT()
  if (when.kind === 'once') return t('schedules.when.once', { when: t('schedules.when.dayClock', { day: weekdayShort(when.at), time: clock(when.at) }) })
  if (when.kind === 'every') return interval(when.minutes)
  if (when.kind === 'biweekly') {
    const w = weeklyOf(when.expr)
    return w ? t('schedules.every.twoWeeks', { days: shortDays(w.days), time: at(w.hour, w.minute) }) : describeWhen(when)
  }
  const p = presetOf(when.expr)
  if (!p) return describeWhen(when)
  if (p.kind === 'hourly') return p.minute === 0 ? t('schedules.every.hourly') : t('schedules.every.hourlyAt', { mm: String(p.minute).padStart(2, '0') })
  const time = at(p.hour, p.minute)
  if (p.kind === 'monthly')
    return p.day === LAST_DAY ? t('schedules.every.monthLastAt', { time }) : t('schedules.every.monthDayAt', { day: p.day, time })
  if (p.kind !== 'weekly') return t(p.kind === 'daily' ? 'schedules.every.dayAt' : 'schedules.every.weekdaysAt', { time })
  const [only] = p.days
  return p.days.length === 1 && only !== undefined
    ? t('schedules.every.weekdayAt', { day: WEEKDAY[only]!, time })
    : t('schedules.every.daysAt', { days: shortDays(p.days), time })
}
