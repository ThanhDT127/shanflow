// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect, useRef, type RefObject } from 'react'
import type { StopAsk } from '../../tasks/stop-tasks'
import { useConfirmKeys } from '../lib/overlay/useConfirmKeys'
import { useDismiss } from '../lib/overlay/useDismiss'
import { useT } from '../../i18n'
import { Button } from '../controls'

export interface StopConfirmProps {
  footRef: RefObject<HTMLDivElement | null>
  armRef: RefObject<HTMLButtonElement | null>
  question: string
  label?: string | undefined
  verb: string
  onCancel: () => void
  onStop: () => void
}

export function StopConfirm({ footRef, armRef, question, label = question, verb, onCancel, onStop }: StopConfirmProps) {
  const t = useT()
  const popRef = useRef<HTMLDivElement>(null)
  useDismiss(true, footRef, onCancel)
  useConfirmKeys(footRef, false)

  useLayoutEffect(() => {
    const pop = popRef.current!
    pop.style.setProperty('--at', `${armRef.current?.offsetLeft ?? 0}px`)
    pop.style.setProperty('--w', `${pop.offsetWidth}px`)
  }, [armRef, question, verb])

  return (
    <div className="stop-pop confirm" role="dialog" aria-label={label} ref={popRef} tabIndex={-1}>
      <div className="sc-q">
        <b>{question}</b>
      </div>
      <div className="sc-acts">
        <Button variant="default" className="sc-cancel" keys={{ key: 'Escape' }} autoFocus onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button variant="danger" className="sc-go" onClick={onStop}>
          {verb}
        </Button>
      </div>
    </div>
  )
}

export function StopAskConfirm({ ask, ...rest }: { ask: StopAsk } & Omit<StopConfirmProps, 'question' | 'label' | 'verb'>) {
  const t = useT()
  const count = { count: ask.commands }
  const question = ask.turn ? t('schedules.bg.stopTurnAndCountQuestion', count) : t('schedules.bg.stopAll.question', count)
  const verb = ask.turn ? t('schedules.bg.stopTurn') : t('schedules.bg.stopAll.verb', count)
  return <StopConfirm {...rest} question={question} verb={verb} />
}
