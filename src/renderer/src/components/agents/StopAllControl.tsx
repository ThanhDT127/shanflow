// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { SessionTask } from '../../store/types'
import { isTaskLive } from '../../tasks/task-status'
import { isLiveBackgroundCommand } from '../../tasks/stop-scope'
import { trace } from '../lib/trace'
import { useConfirmKeys } from '../lib/overlay/useConfirmKeys'
import { useDismiss } from '../lib/overlay/useDismiss'
import { useT } from '../../i18n'
import { Button } from '../controls'

const log = trace('tasks')

export function StopTaskButton({ onClick, stopsTurn }: { onClick: () => void; stopsTurn: boolean }) {
  const t = useT()
  return (
    <button className="stop-task" onClick={onClick} data-tip={t(stopsTurn ? 'schedules.bg.stopTurnTip' : 'schedules.bg.stopTask')}>
      <span className="sq" aria-hidden="true" />
      {t(stopsTurn ? 'schedules.bg.stopTurn' : 'common.stop')}
    </button>
  )
}

export function StopAllControl({
  tasks,
  onStopAll,
  children
}: {
  tasks: Record<string, SessionTask> | undefined
  onStopAll: (taskIds: string[]) => void
  children?: ReactNode
}) {
  const t = useT()
  const [confirming, setConfirming] = useState(false)
  const footRef = useRef<HTMLDivElement>(null)
  const armRef = useRef<HTMLButtonElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  useDismiss(confirming, footRef, () => setConfirming(false))
  useConfirmKeys(footRef, false)

  const live = Object.values(tasks ?? {}).filter(isTaskLive)
  const n = live.length
  const stopsTurn = live.some((task) => task.stopsTurn)
  const verb = stopsTurn ? t('schedules.bg.stopTurn') : t('schedules.bg.stopAll.verb', { count: n })
  const turnQuestion = live.some(isLiveBackgroundCommand) ? 'schedules.bg.stopTurnAndCommandsQuestion' : 'schedules.bg.stopTurnQuestion'
  const question = stopsTurn ? t(turnQuestion) : t('schedules.bg.stopAll.question', { count: n })

  useLayoutEffect(() => {
    const pop = popRef.current
    if (!pop) return
    pop.style.setProperty('--at', `${armRef.current?.offsetLeft ?? 0}px`)
    pop.style.setProperty('--w', `${pop.offsetWidth}px`)
  }, [confirming, verb])

  const commit = (): void => {
    log('roster.stopAll', { n })
    setConfirming(false)
    onStopAll(live.map((task) => task.taskId))
  }

  return (
    <div className="bt-stopfoot" ref={footRef}>
      <button
        ref={armRef}
        className="stop-all"
        aria-haspopup="dialog"
        aria-expanded={confirming}
        onClick={() => setConfirming((v) => !v)}
      >
        <span className="sq" aria-hidden="true" />
        {verb}
      </button>
      {children}
      {confirming && (
        <div className="stop-pop confirm" role="dialog" aria-label={stopsTurn ? question : t('schedules.bg.stopAll.label')} ref={popRef} tabIndex={-1}>
          <div className="sc-q">
            <b>{question}</b>
          </div>
          <div className="sc-acts">
            <Button
              variant="default"
              className="sc-cancel"
              keys={{ key: 'Escape' }}
              autoFocus
              onClick={() => setConfirming(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button variant="danger" className="sc-go" onClick={commit}>
              {verb}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
