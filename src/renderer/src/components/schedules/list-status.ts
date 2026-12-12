// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ScheduledRun, ScheduleView, SessionStatus } from '@shared/protocol'
import type { ThreadItem } from '../../store/types'
import { taskHasProblem } from '../../store/schedule-selectors'
import { getT } from '../../i18n'
import { notStarted, type RunFix, type RunGlyph, type RunLive } from './run-outcome'
import { clock, dateWords, dayClock, dayWord, nextWords } from './when-words'

export type RowStatus =
  | { kind: 'none' }
  | { kind: 'next'; text: string; title?: string | undefined }
  | { kind: 'loud'; glyph: RunGlyph; text: string; need?: boolean; fail?: boolean; fix?: RunFix | undefined; title?: string | undefined }

export interface RowFacts {
  live: RunLive
  needTitle?: string | undefined
  now: number
}

export interface PendingDeadline {
  at: number
  denies: boolean
}

export function pendingDeadline(items: readonly ThreadItem[] | undefined, deadlines: Record<string, number>): PendingDeadline | undefined {
  let soonest: PendingDeadline | undefined
  for (const it of items ?? []) {
    const id = pendingRequestId(it)
    const at = id === undefined ? undefined : deadlines[id]
    if (at !== undefined && (soonest === undefined || at < soonest.at)) soonest = { at, denies: deniesOnSilence(it) }
  }
  return soonest
}

function pendingRequestId(it: ThreadItem): string | undefined {
  if (!('status' in it) || it.status !== 'pending') return undefined
  if (it.role === 'permission') return it.request.id
  if (it.role === 'elicitation') return it.elicitation.requestId
  return 'requestId' in it ? it.requestId : undefined
}

const deniesOnSilence = (it: ThreadItem): boolean => it.role === 'permission' && it.request.kind !== 'plan'

export function deadlineTitle(d: PendingDeadline | undefined): string | undefined {
  if (!d) return undefined
  return getT()(d.denies ? 'schedules.list.deniedAt' : 'schedules.list.needsYouBy', { time: clock(d.at) })
}

export function rowStatus(view: ScheduleView, facts: RowFacts): RowStatus {
  if (!view.enabled) return { kind: 'none' }
  const { status } = facts.live
  if (view.running && (status === 'awaiting-permission' || status === 'awaiting-input')) {
    const permission = status === 'awaiting-permission'
    return { kind: 'loud', glyph: permission ? 'perm' : 'ask', text: getT()('schedules.run.needsYou'), need: true, title: facts.needTitle }
  }
  if (view.running) return { kind: 'loud', glyph: 'run', text: getT()('schedules.run.running'), title: startedTitle(view) }
  if (taskHasProblem(view)) return problemStatus(view, facts.now)
  if (view.nextFireAt === null) return { kind: 'none' }
  return { kind: 'next', text: nextWords(view.nextFireAt, facts.now), title: nextTitle(view, facts.now) }
}

function startedTitle(view: ScheduleView): string | undefined {
  const run = view.runs.find((r) => r.outcome === 'running')
  return run ? getT()('schedules.list.started', { time: clock(run.firedAt) }) : undefined
}

function problemStatus(view: ScheduleView, now: number): RowStatus {
  const run = view.runs.find((r) => r.outcome !== 'running')
  const why = run?.outcome === 'failed' ? null : notStarted(run?.why)
  const title = run ? problemTitle(run, now) : undefined
  return { kind: 'loud', glyph: 'x', fail: true, text: why ? why.short : getT()('schedules.run.failed'), fix: why?.fix, title }
}

function problemTitle(run: ScheduledRun, now: number): string {
  const t = getT()
  const which = { day: dayWord(run.scheduledFor, now), time: clock(run.scheduledFor) }
  if (run.outcome === 'failed')
    return t('schedules.list.runFailed', { ...which, reason: run.why?.kind === 'error' ? run.why.message : t('schedules.run.sessionError') })
  const why = notStarted(run.why)
  return t('schedules.list.runNotStarted', { ...which, reason: why.title ?? why.text })
}

function nextTitle(view: ScheduleView, now: number): string | undefined {
  const t = getT()
  if (view.target.kind === 'kept-session' && view.expiresAt !== undefined)
    return t('schedules.list.keptEnds', { date: dateWords(view.expiresAt) })
  if (view.expiresAt !== undefined) return t('schedules.list.ends', { date: dateWords(view.expiresAt) })
  const last = view.runs.find((r) => r.outcome === 'done' && r.endedAt !== undefined)
  return last?.endedAt ? t('schedules.list.lastFinished', { when: dayClock(last.endedAt, now) }) : undefined
}

export function leadGlyph(view: ScheduleView, status: SessionStatus | undefined, unseen: boolean): RunGlyph | null {
  if (view.target.kind === 'session') return null
  if (status === 'awaiting-permission') return 'perm'
  if (status === 'awaiting-input') return 'ask'
  if (status === 'running') return 'run'
  if (taskHasProblem(view)) return view.runs.find((r) => r.outcome !== 'running')?.outcome === 'failed' ? 'error' : 'x'
  return unseen ? 'done' : null
}
