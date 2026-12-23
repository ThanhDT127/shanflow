// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import type { BoardCommand } from '@shared/protocol'
import type { BoardFormAt } from '../../store/slices/board-surface'
import { useT } from '../../i18n'
import { Button } from '../controls'
import { RailMenu } from '../sidebar/RailMenu'
import { moveThenTopic, refocusCardAfter } from './board-act'
import { useBoardHost } from './board-host'

export function useCloseBoardForm(): () => void {
  const host = useBoardHost()
  return () => host.store.getState().setBoardForm(null)
}

export function useBoardFormAct(): (command: BoardCommand, topic?: BoardCommand | null) => void {
  const host = useBoardHost()
  return (command, topic = null) => {
    const s = host.store.getState()
    const fromKeyboard = !!s.boardForm && 'at' in s.boardForm && !!s.boardForm.at.fromKeyboard
    s.setBoardForm(null)
    const done = moveThenTopic(s, command, topic)
    if (fromKeyboard && 'itemNumber' in command) refocusCardAfter(done, command.itemNumber)
  }
}

interface SmallFormProps {
  at: BoardFormAt
  head: string
  submit: string
  ready?: boolean | undefined
  children: ReactNode
  onSubmit: () => void
}

export function BoardSmallForm({ at, head, submit, ready = true, children, onSubmit }: SmallFormProps) {
  const t = useT()
  const close = useCloseBoardForm()
  return (
    <RailMenu pos={at} onClose={close} className="bd-form">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
      >
        <div className="h">{head}</div>
        {children}
        <div className="row">
          <span className="gap" />
          <Button onClick={close}>{t('common.cancel')}</Button>
          <Button variant="primary" submit disabled={!ready}>
            {submit}
          </Button>
        </div>
      </form>
    </RailMenu>
  )
}
