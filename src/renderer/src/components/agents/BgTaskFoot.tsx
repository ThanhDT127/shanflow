// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, type Ref } from 'react'
import type { SessionTask } from '../../store/types'
import { isTaskLive } from '../../tasks/task-status'
import type { StopTasks } from '../../tasks/stop-tasks'
import { StopAskConfirm } from './StopConfirm'
import { useStopAsk } from './useStopAsk'
import { trace } from '../lib/trace'
import { useT } from '../../i18n'

const log = trace('tasks')

function RedirectButton({ onClick }: { onClick: () => void }) {
  const t = useT()
  return (
    <button
      className="redirect"
      onClick={onClick}
      aria-label={t('schedules.bg.redirect.label')}
      data-tip={t('schedules.bg.redirect.tip')}
    >
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
        <path d="M3 8h8M8 4l4 4-4 4" />
        <path d="M13 3v2" />
      </svg>
      <span className="rd-word">{t('schedules.bg.redirect.word')}</span>
    </button>
  )
}

function StopTaskButton({ ref, onClick, stopsTurn, disabled }: { ref: Ref<HTMLButtonElement>; onClick: () => void; stopsTurn: boolean; disabled: boolean }) {
  const t = useT()
  return (
    <button
      ref={ref}
      className="stop-task"
      onClick={onClick}
      disabled={disabled}
      data-tip={t(stopsTurn ? 'schedules.bg.stopTurnTip' : 'schedules.bg.stopTask')}
    >
      <span className="sq" aria-hidden="true" />
      {t(stopsTurn ? 'schedules.bg.stopTurn' : 'common.stop')}
    </button>
  )
}

export interface TaskFootActs {
  onRedirect: (task: SessionTask) => void
  onStop: StopTasks
}

export function BgTaskFoot({ liveTask, ownedLive, acts }: { liveTask: SessionTask | undefined; ownedLive: SessionTask[]; acts: TaskFootActs }) {
  const { ask, pending, stop, agree, cancel } = useStopAsk(acts.onStop)
  const footRef = useRef<HTMLDivElement>(null)
  const armRef = useRef<HTMLButtonElement>(null)
  const run = isTaskLive(liveTask) ? liveTask : undefined
  const redirect = run
    ? () => {
        log('detail.redirect', { taskId: run.taskId })
        acts.onRedirect(run)
      }
    : undefined
  const stoppable = [...(run ? [run] : []), ...ownedLive]
  if (!stoppable.length) return null
  const stopRun = (): void => {
    if (ask) return cancel()
    const taskIds = stoppable.map((t) => t.taskId)
    log('detail.stopTask', { taskIds })
    void stop(taskIds)
  }
  return (
    <div className="bt-stopfoot" ref={footRef}>
      {redirect && <RedirectButton onClick={redirect} />}
      <StopTaskButton ref={armRef} onClick={stopRun} stopsTurn={stoppable.some((t) => t.stopsTurn)} disabled={pending} />
      {ask && <StopAskConfirm footRef={footRef} armRef={armRef} ask={ask} onCancel={cancel} onStop={() => void agree()} />}
    </div>
  )
}
