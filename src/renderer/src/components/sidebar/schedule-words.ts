// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ScheduleView, Session } from '@shared/protocol'
import { taskHasProblem } from '../../store/schedule-selectors'
import { dayClock, inLine, nextWords } from '../schedules/when-words'
import { whenPhrase } from '../schedules/when-phrase'
import { plural } from '../lib/plural'
import { getT } from '../../i18n'

export const nextInLine = (ms: number, now = Date.now()): string => nextWords(ms, now)

export function repeatWords(repeat: ScheduleView, now = Date.now()): string {
  return repeat.when.kind === 'once' ? getT()('chrome.repeat.at', { when: nextInLine(repeat.when.at, now) }) : inLine(whenPhrase(repeat.when))
}

const fullUnits = (words: string): string => words.replace(/\b(\d+) min\b/, (_, n: string) => plural(Number(n), 'minute'))

const repeatPhrase = (repeat: ScheduleView): string =>
  getT()(repeat.when.kind === 'once' ? 'chrome.repeat.sends' : 'chrome.repeat.repeats', { words: fullUnits(repeatWords(repeat)) })

export function repeatTip(repeat: ScheduleView): string {
  const phrase = repeatPhrase(repeat)
  return phrase[0]!.toUpperCase() + phrase.slice(1)
}

export const repeatChipTip = repeatTip

export function runWhen(task: ScheduleView, session: Session): number {
  return task.runs.find((r) => r.id === session.scheduledRun?.runId)?.scheduledFor ?? session.createdAt
}

export function runName(task: ScheduleView | undefined, session: Session, now = Date.now()): string | undefined {
  return task && session.title === task.name ? dayClock(runWhen(task, session), now) : undefined
}

export function scheduledTip(waiting: number, schedules: readonly ScheduleView[]): string {
  const problems = schedules.filter(taskHasProblem)
  const failed = problems.filter((t) => t.runs.find((r) => r.outcome !== 'running')?.outcome === 'failed').length
  const notStarted = problems.length - failed
  const t = getT()
  return [
    waiting ? t('chrome.scheduled.runsNeedYou', { count: waiting }) : '',
    notStarted ? t('chrome.scheduled.tasksDidntStart', { count: notStarted }) : '',
    failed ? t('chrome.scheduled.tasksFailed', { count: failed }) : ''
  ]
    .filter(Boolean)
    .join(' · ')
}

export function quitScheduledLine(n: number): string {
  return getT()('chrome.scheduled.quitLine', { count: n })
}

export function quitScheduledTip(schedules: readonly ScheduleView[], sessions: readonly Session[]): string {
  const names = schedules
    .filter((t) => t.enabled && t.nextFireAt !== null)
    .map((t) => {
      if (t.target.kind !== 'session') return t.name
      const sid = t.target.sessionId
      const title = sessions.find((s) => s.id === sid)?.title
      return title ? getT()('chrome.scheduled.repeatIn', { title }) : getT()('chrome.scheduled.repeatInSession')
    })
  return names.join(' · ')
}
