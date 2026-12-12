// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useMemo } from 'react'
import type { ScheduleView } from '@shared/protocol'
import { useStore } from '../../store'
import { repeatsOf, taskOfRun } from '../../store/schedule-selectors'
import { ScheduleClock } from '../icons'
import { useAppPopover } from '../lib/overlay/useAppPopover'
import { draftOf } from '../schedules/schedule-actions'
import { dateWords } from '../schedules/when-words'
import { whenPhrase } from '../schedules/when-phrase'
import { nextInLine, repeatChipTip, repeatWords } from '../sidebar/schedule-words'
import { trace } from '../lib/trace'
import { FactDot } from '../lib/FactDot'
import { useT } from '../../i18n'
import { Button, Switch } from '../controls'

const log = trace('app')

function scheduleActs(t: ScheduleView, close: () => void) {
  const s = useStore.getState()
  return {
    flip: () => {
      log('schedule-pop', { action: t.enabled ? 'pause' : 'resume', taskId: t.id })
      void s.setScheduleEnabled(t.id, !t.enabled)
    },
    edit: () => {
      close()
      log('schedule-pop', { action: 'edit', taskId: t.id })
      s.openScheduleForm(draftOf(t), t.id)
    },
    allRuns: () => {
      close()
      log('schedule-pop', { action: 'allRuns', taskId: t.id })
      s.openSchedules(t.id)
    },
    stop: () => {
      close()
      log('schedule-pop', { action: 'stop', taskId: t.id })
      void s.deleteSchedule(t.id)
    }
  }
}

export function TaskSection({ task, close }: { task: ScheduleView; close: () => void }) {
  const acts = scheduleActs(task, close)
  const t = useT()
  return (
    <div className="sp-sec">
      <div className="sp-head">
        <b>{task.name}</b>
        <Switch
          on={task.enabled}
          ariaLabel={t(task.enabled ? 'chrome.schedule.taskOn' : 'chrome.schedule.taskPaused', { name: task.name })}
          onChange={acts.flip}
        />
      </div>
      <div className="sp-line">
        {whenPhrase(task.when)}
        {task.enabled && task.nextFireAt !== null && (
          <span className="x">
            <FactDot />
            {t('chrome.schedule.next', { when: nextInLine(task.nextFireAt) })}
          </span>
        )}
      </div>
      <div className="sp-acts">
        <Button small onClick={acts.edit}>
          {t('chrome.schedule.edit')}
        </Button>
        <button type="button" className="sp-link" onClick={acts.allRuns}>
          {t('chrome.schedule.allRuns')}
        </button>
      </div>
    </div>
  )
}

export function RepeatSection({ repeat, close }: { repeat: ScheduleView; close: () => void }) {
  const acts = scheduleActs(repeat, close)
  const t = useT()
  const next = repeat.enabled && repeat.nextFireAt !== null ? t('chrome.schedule.nextCap', { when: nextInLine(repeat.nextFireAt) }) : ''
  return (
    <div className="sp-sec">
      <div className="sp-head">
        <b>{whenPhrase(repeat.when)}</b>
        <Switch
          on={repeat.enabled}
          ariaLabel={t(repeat.enabled ? 'chrome.schedule.repeatOn' : 'chrome.schedule.repeatPaused')}
          onChange={acts.flip}
        />
      </div>
      <div className="sp-q">{repeat.prompt}</div>
      <div className="sp-line">
        {next}
        {repeat.expiresAt !== undefined && (
          <span className="x">
            {next ? (
              <>
                <FactDot />
                {t('chrome.schedule.ends', { date: dateWords(repeat.expiresAt) })}
              </>
            ) : (
              t('chrome.schedule.endsCap', { date: dateWords(repeat.expiresAt) })
            )}
          </span>
        )}
      </div>
      <div className="sp-acts">
        <Button small onClick={acts.edit}>
          {t('chrome.schedule.edit')}
        </Button>
        <Button small variant="danger" onClick={acts.stop}>
          {t('common.stop')}
        </Button>
      </div>
    </div>
  )
}

export function RunChip() {
  const task = useStore((s) =>
    s.view === 'session' ? taskOfRun(s.schedules, s.sessions.find((x) => x.id === s.activeId)) : undefined
  )
  const t = useT()
  if (!task) return null
  const open = (): void => {
    log('schedule-chip-open', { taskId: task.id })
    useStore.getState().openSchedules(task.id)
  }
  return (
    <>
      <span className="sched-wrap lead no-drag">
        <button type="button" className="sched-chip" data-tip={t('chrome.schedule.taskTip', { name: task.name })} onClick={open}>
          <ScheduleClock className="ck" />
          <span className="sc-t">{task.name}</span>
        </button>
      </span>
      <span className="tb-sep" aria-hidden="true">
        /
      </span>
    </>
  )
}

const soonestFirst = (a: ScheduleView, b: ScheduleView): number => (a.nextFireAt ?? Infinity) - (b.nextFireAt ?? Infinity)

export function RepeatChip() {
  const pop = useAppPopover<HTMLSpanElement>()
  const sessionId = useStore((s) => (s.view === 'session' ? s.activeId : null))
  const schedules = useStore((s) => s.schedules)
  const repeats = useMemo(
    () => (sessionId ? repeatsOf(schedules, sessionId).sort(soonestFirst) : []),
    [schedules, sessionId]
  )
  const first = repeats[0]
  const asked = useStore((s) => s.schedulePopFor !== null && s.schedulePopFor === sessionId)
  const setOpen = pop.setOpen
  const t = useT()
  useEffect(() => {
    if (!asked || !first) return
    setOpen(true)
    useStore.setState({ schedulePopFor: null })
  }, [asked, first, setOpen])
  if (!first) return null
  return (
    <span className="sched-wrap no-drag" ref={pop.ref}>
      <button
        type="button"
        className="sched-chip"
        aria-haspopup="dialog"
        aria-expanded={pop.open}
        data-tip={repeatChipTip(first)}
        onClick={pop.toggle}
      >
        <ScheduleClock className="ck" />
        <span className="sc-t">{repeatWords(first)}</span>
      </button>
      {pop.open && (
        <div className="sched-pop" role="dialog" aria-label={t('chrome.schedule.repeatPop')}>
          {repeats.map((r) => (
            <RepeatSection key={r.id} repeat={r} close={pop.close} />
          ))}
        </div>
      )}
    </span>
  )
}
