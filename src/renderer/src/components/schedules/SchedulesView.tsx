// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useMemo, useState } from 'react'
import type { ScheduleView, ScheduleWhen, SessionStatus } from '@shared/protocol'
import type { MessageKey } from '@shared/i18n'
import { presetCron } from '@shared/schedule-time'
import { useStore } from '../../store'
import { shownStatuses } from '../../store/session-status'
import { liveRunSession, runRowSessionIds } from '../../store/schedule-selectors'
import { trace } from '../lib/trace'
import { useT } from '../../i18n'
import { DeleteSheet } from './DeleteSheet'
import { PlusMark } from './marks'
import { ScheduleRow } from './ScheduleRow'
import { whenPhrase } from './when-phrase'
import { TaskPage } from './TaskPage'
import { inSession, scheduleName, useClock } from './schedule-actions'
import { Button } from '../controls'

const log = trace('schedules')

const cron = (kind: 'weekdays' | 'daily', hour: number): ScheduleWhen => ({ kind: 'cron', expr: presetCron({ kind, hour, minute: 0 }) })

const EXAMPLES: { prompt: MessageKey; when: ScheduleWhen }[] = [
  { prompt: 'schedules.view.example.deps', when: cron('weekdays', 9) },
  { prompt: 'schedules.view.example.tests', when: cron('daily', 2) },
  {
    prompt: 'schedules.view.example.changelog',
    when: { kind: 'cron', expr: presetCron({ kind: 'weekly', days: [1], hour: 8, minute: 0 }) }
  }
]

const WAITING: ReadonlySet<SessionStatus | undefined> = new Set(['awaiting-permission', 'awaiting-input'])

function activeOrder(statuses: Record<string, SessionStatus>): (a: ScheduleView, b: ScheduleView) => number {
  const waits = (t: ScheduleView): number => {
    const sid = t.running ? liveRunSession(t) : undefined
    return sid && WAITING.has(statuses[sid]) ? 0 : 1
  }
  return (a, b) => waits(a) - waits(b) || (a.nextFireAt ?? Infinity) - (b.nextFireAt ?? Infinity)
}

function Empty() {
  const t = useT()
  const openScheduleForm = useStore((s) => s.openScheduleForm)
  return (
    <div className="sch-empty">
      <b>{t('schedules.view.emptyTitle')}</b>
      <p>{t('schedules.view.emptyBody')}</p>
      <div className="ex-list">
        {EXAMPLES.map((ex) => (
          <button key={ex.prompt} type="button" className="ex" onClick={() => openScheduleForm({ prompt: t(ex.prompt), when: ex.when })}>
            {t(ex.prompt)}
            <span className="w">{whenPhrase(ex.when)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function ScheduleList({ onDelete }: { onDelete: (view: ScheduleView) => void }) {
  const t = useT()
  const schedules = useStore((s) => s.schedules)
  const sessions = useStore((s) => s.sessions)
  const statuses = useStore(shownStatuses)
  const openScheduleForm = useStore((s) => s.openScheduleForm)
  const now = useClock()
  const runSids = useMemo(() => runRowSessionIds(schedules, sessions).shown, [schedules, sessions])
  const active = schedules.filter((t) => t.enabled && !inSession(t)).sort(activeOrder(statuses))
  const repeats = schedules.filter((t) => t.enabled && inSession(t)).sort(activeOrder(statuses))
  const paused = schedules.filter((t) => !t.enabled)
  const rows = (list: ScheduleView[]) => (
    <div className="sch-list">
      {list.map((t) => (
        <ScheduleRow key={t.id} view={t} now={now} runSid={runSids.get(t.id)} onDelete={onDelete} />
      ))}
    </div>
  )
  return (
    <>
      <div className="sch-head">
        <h1>{t('schedules.view.title')}</h1>
        <Button
          variant="primary"
          onClick={() => {
            log('new')
            openScheduleForm()
          }}
        >
          <PlusMark />
          {t('schedules.form.newTitle')}
        </Button>
      </div>
      {schedules.length === 0 && <Empty />}
      {active.length > 0 && <div className="sch-top">{rows(active)}</div>}
      {repeats.length > 0 && (
        <>
          <div className="sch-sec">{t('schedules.view.inSession')}</div>
          {rows(repeats)}
        </>
      )}
      {paused.length > 0 && (
        <>
          <div className="sch-sec">{t('schedules.view.paused')}</div>
          {rows(paused)}
        </>
      )}
    </>
  )
}

export function SchedulesView() {
  const task = useStore((s) => (s.scheduleTaskId ? s.schedules.find((t) => t.id === s.scheduleTaskId) : undefined))
  const deleteSchedule = useStore((s) => s.deleteSchedule)
  const [deleting, setDeleting] = useState<ScheduleView | null>(null)
  return (
    <div className="sch-view" data-region="main" tabIndex={-1}>
      <div className="sch-col">{task ? <TaskPage task={task} onDelete={setDeleting} /> : <ScheduleList onDelete={setDeleting} />}</div>
      {deleting && (
        <DeleteSheet
          name={scheduleName(deleting)}
          onCancel={() => setDeleting(null)}
          onDelete={() => {
            log('delete', { id: deleting.id })
            setDeleting(null)
            void deleteSchedule(deleting.id)
          }}
        />
      )}
    </div>
  )
}
