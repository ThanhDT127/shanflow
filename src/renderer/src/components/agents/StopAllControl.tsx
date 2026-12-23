// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import type { SessionTask } from '../../store/types'
import { isTaskLive } from '../../tasks/task-status'
import type { StopTasks } from '../../tasks/stop-tasks'
import { useStopAll } from './useStopAll'

export function StopAllControl({
  tasks,
  onStopAll,
  children
}: {
  tasks: Record<string, SessionTask> | undefined
  onStopAll: StopTasks
  children?: ReactNode
}) {
  const live = Object.values(tasks ?? {}).filter(isTaskLive)
  const { footRef, armRef, verb, open, pending, arm, confirm } = useStopAll(live, live.length, onStopAll)
  return (
    <div className="bt-stopfoot" ref={footRef}>
      <button ref={armRef} className="stop-all" aria-haspopup="dialog" aria-expanded={open} disabled={pending} onClick={arm}>
        <span className="sq" aria-hidden="true" />
        {verb}
      </button>
      {children}
      {confirm}
    </div>
  )
}
