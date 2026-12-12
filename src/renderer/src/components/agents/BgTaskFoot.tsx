// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SessionTask } from '../../store/types'
import { isTaskLive } from '../../tasks/task-status'
import { StopAllControl, StopTaskButton } from './StopAllControl'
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

export interface TaskFootActs {
  onRedirect: (task: SessionTask) => void
  onStop: (taskIds: string[]) => void
  onStopAll: () => void
}

export function BgTaskFoot({
  liveTask,
  ownedLive,
  tasks,
  parked,
  acts
}: {
  liveTask: SessionTask | undefined
  ownedLive: SessionTask[]
  tasks: Record<string, SessionTask> | undefined
  parked: boolean
  acts: TaskFootActs
}) {
  const run = isTaskLive(liveTask) ? liveTask : undefined
  const redirect = run
    ? () => {
        log('detail.redirect', { taskId: run.taskId })
        acts.onRedirect(run)
      }
    : undefined
  const stoppable = [...(run ? [run] : []), ...ownedLive]
  const stopRun =
    stoppable.length > 0
      ? () => {
          log('detail.stopTask', { taskIds: stoppable.map((t) => t.taskId) })
          acts.onStop(stoppable.map((t) => t.taskId))
        }
      : undefined
  const lead = (
    <>
      {redirect && <RedirectButton onClick={redirect} />}
      {stopRun && <StopTaskButton onClick={stopRun} />}
    </>
  )
  if (parked) return <StopAllControl tasks={tasks} where="detail" lead={lead} onStopAll={acts.onStopAll} />
  if (!stopRun) return null
  return <div className="bt-stopfoot">{lead}</div>
}
