// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState, type ReactNode } from 'react'
import type { SessionTask } from '../../store/types'
import { isTaskLive } from '../../tasks/task-status'
import { isLiveBackgroundCommand } from '../../tasks/stop-scope'
import type { StopTasks } from '../../tasks/stop-tasks'
import { trace } from '../lib/trace'
import { useT } from '../../i18n'
import { StopAskConfirm, StopConfirm } from './StopConfirm'
import { useStopAsk } from './useStopAsk'

const log = trace('tasks')

export function StopAllControl({
  tasks,
  onStopAll,
  children
}: {
  tasks: Record<string, SessionTask> | undefined
  onStopAll: StopTasks
  children?: ReactNode
}) {
  const t = useT()
  const [confirming, setConfirming] = useState(false)
  const { ask, pending, stop, agree, cancel } = useStopAsk(onStopAll)
  const footRef = useRef<HTMLDivElement>(null)
  const armRef = useRef<HTMLButtonElement>(null)
  const pop = { footRef, armRef }

  const live = Object.values(tasks ?? {}).filter(isTaskLive)
  const n = live.length
  const stopsTurn = live.some((task) => task.stopsTurn)
  const verb = stopsTurn ? t('schedules.bg.stopTurn') : t('schedules.bg.stopAll.verb', { count: n })
  const turnQuestion = live.some(isLiveBackgroundCommand) ? 'schedules.bg.stopTurnAndCommandsQuestion' : 'schedules.bg.stopTurnQuestion'
  const question = stopsTurn ? t(turnQuestion) : t('schedules.bg.stopAll.question', { count: n })

  const arm = (): void => {
    cancel()
    setConfirming(!confirming && !ask)
  }
  const commit = (): void => {
    log('roster.stopAll', { n })
    setConfirming(false)
    void stop(live.map((task) => task.taskId), true)
  }

  return (
    <div className="bt-stopfoot" ref={footRef}>
      <button
        ref={armRef}
        className="stop-all"
        aria-haspopup="dialog"
        aria-expanded={confirming || !!ask}
        disabled={pending}
        onClick={arm}
      >
        <span className="sq" aria-hidden="true" />
        {verb}
      </button>
      {children}
      {confirming && (
        <StopConfirm
          {...pop}
          question={question}
          label={stopsTurn ? question : t('schedules.bg.stopAll.label')}
          verb={verb}
          onCancel={() => setConfirming(false)}
          onStop={commit}
        />
      )}
      {ask && <StopAskConfirm {...pop} ask={ask} onCancel={cancel} onStop={() => void agree()} />}
    </div>
  )
}
