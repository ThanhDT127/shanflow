// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'
import type { SessionTask } from '../../store/types'
import { isLiveBackgroundCommand } from '../../tasks/stop-scope'
import type { StopTasks } from '../../tasks/stop-tasks'
import { trace } from '../lib/trace'
import { useT } from '../../i18n'
import { StopAskConfirm, StopConfirm } from './StopConfirm'
import { useStopAsk } from './useStopAsk'

const log = trace('tasks')

export function useStopAll(live: SessionTask[], count: number, onStopAll: StopTasks) {
  const t = useT()
  const [confirming, setConfirming] = useState(false)
  const { ask, pending, stop, agree, cancel } = useStopAsk(onStopAll)
  const footRef = useRef<HTMLDivElement>(null)
  const armRef = useRef<HTMLButtonElement>(null)
  const pop = { footRef, armRef }

  const stopsTurn = live.some((task) => task.stopsTurn)
  const verb = stopsTurn ? t('schedules.bg.stopTurn') : t('schedules.bg.stopAll.verb', { count })
  const turnQuestion = live.some(isLiveBackgroundCommand) ? 'schedules.bg.stopTurnAndCommandsQuestion' : 'schedules.bg.stopTurnQuestion'
  const question = stopsTurn ? t(turnQuestion) : t('schedules.bg.stopAll.question', { count })

  const arm = (): void => {
    cancel()
    setConfirming(!confirming && !ask)
  }
  const commit = (): void => {
    log('stopAll', { count })
    setConfirming(false)
    void stop(live.map((task) => task.taskId), true)
  }

  const confirm = confirming ? (
    <StopConfirm
      {...pop}
      question={question}
      label={stopsTurn ? question : t('schedules.bg.stopAll.label')}
      verb={verb}
      onCancel={() => setConfirming(false)}
      onStop={commit}
    />
  ) : ask ? (
    <StopAskConfirm {...pop} ask={ask} onCancel={cancel} onStop={() => void agree()} />
  ) : null

  return { footRef, armRef, verb, open: confirming || !!ask, pending, arm, confirm }
}
