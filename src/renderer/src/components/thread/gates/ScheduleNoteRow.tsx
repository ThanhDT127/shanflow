// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment, type ReactNode } from 'react'
import {
  asSessionId,
  type ExpiredCard,
  type ScheduleAction,
  type ScheduleNote,
  type ScheduleWhen
} from '@shared/protocol'
import { ENGINE_NAME } from '@shared/codex'
import { MIN_INTERVAL_MIN, formatClock } from '@shared/schedule-time'
import { absoluteTime, useStore } from '../../../store'
import { ScheduleClock } from '../../icons'
import { trace } from '../../lib/trace'
import { FactDot } from '../../lib/FactDot'
import { clipPrompt } from '../schedule-words'
import { whenPhrase } from '../../schedules/when-phrase'
import { inLine, relClock } from '../../schedules/when-words'
import { useThreadEngine, useThreadSession } from '../thread-engine'
import type { MessageKey } from '@shared/i18n'
import { getT, useT } from '../../../i18n'
import { richT } from '../../../i18n/rich'

const log = trace('thread')

type CardNote = Extract<ScheduleNote, { kind: 'card' }>
type Again = { label: string; prompt: string; when: ScheduleWhen }
interface NoteLine {
  body: ReactNode
  tip?: string | undefined
  again?: Again | undefined
  openTask?: string | undefined
}

const dotted = (...parts: ReactNode[]): ReactNode =>
  parts
    .filter((p) => p !== false && p !== '' && p !== undefined)
    .map((p, i) => (
      <Fragment key={i}>
        {i > 0 && <FactDot />}
        {p}
      </Fragment>
    ))

const named = (key: MessageKey, name: string): ReactNode => richT(getT(), key, { name: <b>{name}</b> })

const howOften = ({ when, summary = '' }: { when?: ScheduleWhen | undefined; summary?: string | undefined }): string => inLine(when ? whenPhrase(when) : summary)

const ACCEPTED: Record<ScheduleAction, (n: CardNote) => ReactNode> = {
  create: (n) =>
    dotted(
      named('thread.scheduleNote.scheduled', n.name),
      n.firstAt !== undefined && getT()('thread.scheduleNote.firstRun', { when: relClock(n.firstAt, Date.now()) })
    ),
  update: (n) => dotted(named('thread.scheduleNote.changed', n.name), howOften(n)),
  delete: (n) => dotted(named('thread.scheduleNote.deleted', n.name), getT()('thread.scheduleNote.runsKept')),
  repeat: (n) =>
    dotted(getT()('thread.scheduleNote.repeating', { every: howOften(n) }), <b>{clipPrompt(n.name)}</b>)
}

const DECLINED: Record<ScheduleAction, (n: CardNote) => ReactNode> = {
  create: (n) => dotted(getT()('thread.scheduleCard.notScheduled'), <b>{n.name}</b>),
  update: (n) => dotted(getT()('thread.scheduleCard.notChanged'), <b>{n.name}</b>),
  delete: (n) => named('thread.scheduleNote.kept', n.name),
  repeat: (n) => dotted(getT()('thread.scheduleCard.notRepeated'), <b>{clipPrompt(n.name)}</b>)
}

const EDITING = {
  schedule: (name: string): ReactNode => dotted(getT()('thread.scheduleNote.openedSchedule'), <b>{name}</b>),
  repeat: (name: string): ReactNode => dotted(getT()('thread.scheduleNote.openedRepeat'), <b>{clipPrompt(name)}</b>)
}

const noAnswer = (): string => getT()('thread.scheduleNote.noAnswer')

function cardLine(n: CardNote): NoteLine {
  if (n.outcome === 'accepted')
    return { body: ACCEPTED[n.action](n), openTask: n.action === 'create' ? n.taskId : undefined }
  if (n.outcome === 'edit') return { body: EDITING[n.action === 'repeat' ? 'repeat' : 'schedule'](n.name) }
  const declined = DECLINED[n.action](n)
  return n.outcome === 'no-answer'
    ? { body: dotted(declined, noAnswer()), tip: getT()('thread.scheduleNote.expiredTip') }
    : { body: declined }
}

const timed = (at: number): ReactNode => <span data-tip={absoluteTime(at)}>{formatClock(at)}</span>

const EXPIRED: Record<ExpiredCard, (label: string, at: number) => ReactNode> = {
  permission: (label, at) => dotted(getT()('thread.approval.denied'), noAnswer(), <code>{label}</code>, timed(at)),
  send: (label, at) => dotted(named('thread.scheduleNote.notSentTo', label), noAnswer(), timed(at)),
  start: (label) => dotted(getT()('thread.start.notStarted'), <b>{label}</b>, noAnswer()),
  elicitation: (label) => dotted(named('thread.scheduleNote.signInSkipped', label), noAnswer()),
  question: (label, at) =>
    dotted(getT()('thread.scheduleNote.unanswered'), <span className="x">{`“${label}”`}</span>, timed(at)),
  schedule: (label) => dotted(getT()('thread.scheduleCard.notScheduled'), <b>{label}</b>, noAnswer())
}

function expiredTip(card: ExpiredCard, immediate: boolean | undefined): string {
  if (card === 'question') return getT()('thread.scheduleNote.questionTip')
  return getT()(immediate ? 'thread.scheduleNote.atOnceTip' : 'thread.scheduleNote.expiredTip')
}

function endedLine(n: Extract<ScheduleNote, { kind: 'repeat-ended' }>, at: number, agent: string): NoteLine {
  const t = getT()
  const again = { prompt: n.prompt, when: n.when }
  switch (n.why) {
    case 'expired':
      return {
        body: dotted(t('thread.scheduleNote.endedAfter'), <b>{clipPrompt(n.prompt)}</b>),
        again: { label: t('thread.scheduleNote.repeatAgain'), ...again }
      }
    case 'archived':
      return { body: t('thread.scheduleNote.endedArchived'), again: { label: t('thread.scheduleNote.repeatAgain'), ...again } }
    case 'bypass':
      return {
        body: t('thread.scheduleNote.stoppedBypass'),
        tip: t('thread.scheduleNote.bypassTip'),
        again: { label: t('thread.scheduleNote.restart'), ...again }
      }
    case 'agent':
      return { body: dotted(t('thread.scheduleNote.stopped'), timed(at)), tip: t('thread.scheduleNote.agentEnded', { agent }) }
  }
}

function repeatingLine(n: Extract<ScheduleNote, { kind: 'repeating' }>): NoteLine {
  const t = getT()
  const asked = n.roundedFrom
  const every = asked === undefined ? howOften(n) : t('thread.scheduleNote.shortest', { min: String(MIN_INTERVAL_MIN) })
  const tip = asked === undefined ? undefined : t('thread.scheduleNote.roundedUp', { count: asked })
  return {
    body: dotted(t('thread.scheduleNote.repeating', { every }), <b>{clipPrompt(n.prompt)}</b>),
    tip
  }
}

function noteLine(note: ScheduleNote, at: number, agent: string): NoteLine {
  const t = getT()
  switch (note.kind) {
    case 'card':
      return cardLine(note)
    case 'repeating':
      return repeatingLine(note)
    case 'loop-usage':
      return { body: richT(t, 'thread.scheduleNote.loopUsage', { example: <code>/loop 10m check CI</code> }) }
    case 'repeat-ended':
      return endedLine(note, at, agent)
    case 'repeat-refused':
      return {
        body: t('thread.scheduleNote.notStartedBypass'),
        tip: t('thread.scheduleNote.bypassTip'),
        again: { label: t('thread.scheduleNote.setUp'), prompt: note.prompt, when: note.when }
      }
    case 'expired':
      return { body: EXPIRED[note.card](note.label, at), tip: expiredTip(note.card, note.immediate) }
  }
}

export function ScheduleNoteRow({ note, at }: { note: ScheduleNote; at: number }) {
  useT()
  const line = noteLine(note, at, ENGINE_NAME[useThreadEngine()])
  return (
    <div className={`perm-note sch-rec${note.kind === 'expired' ? ' exp' : ''}`} data-tip={line.tip}>
      <ScheduleClock />
      <span className="nr-t">
        {line.body}
        {line.again && <AgainAction again={line.again} />}
      </span>
      {line.openTask && <OpenTask taskId={line.openTask} />}
    </div>
  )
}

function AgainAction({ again }: { again: Again }) {
  const sessionId = useThreadSession()
  const openScheduleForm = useStore((s) => s.openScheduleForm)
  const open = (): void => {
    log('schedule-note-again', { sid: sessionId, label: again.label })
    openScheduleForm({
      prompt: again.prompt,
      when: again.when,
      target: { kind: 'session', sessionId: asSessionId(sessionId) }
    })
  }
  return (
    <>
      <FactDot />
      <button type="button" className="act" onClick={open}>
        {again.label}
      </button>
    </>
  )
}

function OpenTask({ taskId }: { taskId: string }) {
  const t = useT()
  const listed = useStore((s) => s.schedules.some((t) => t.id === taskId))
  const openSchedules = useStore((s) => s.openSchedules)
  if (!listed) return null
  return (
    <button type="button" className="open" onClick={() => openSchedules(taskId)}>
      {t('thread.scheduleNote.open')}
    </button>
  )
}
