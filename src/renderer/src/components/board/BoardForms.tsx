// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState, type ReactNode } from 'react'
import type { Board, BoardCommand, BoardItem } from '@shared/protocol'
import { boardItemByNumber, boardStageById, boardStageName, nextBoardStage } from '@shared/board/board-read'
import type { BoardForm, BoardFormAt } from '../../store/slices/board-surface'
import { useT } from '../../i18n'
import { Button, Field } from '../controls'
import { RailMenu } from '../sidebar/RailMenu'
import { ConfirmSheet } from '../sidebar/ConfirmSheet'
import { refocusCardAfter } from './board-act'
import { useBoard, useBoardHost } from './board-host'

interface SmallFormProps {
  at: BoardFormAt
  head: string
  submit: string
  children: ReactNode
  onSubmit: () => void
}

export function BoardSmallForm({ at, head, submit, children, onSubmit }: SmallFormProps) {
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
          <Button variant="primary" submit>
            {submit}
          </Button>
        </div>
      </form>
    </RailMenu>
  )
}

function useCloseBoardForm(): () => void {
  const host = useBoardHost()
  return () => host.store.getState().setBoardForm(null)
}

function useBoardFormAct(): (command: BoardCommand) => void {
  const host = useBoardHost()
  return (command) => {
    const s = host.store.getState()
    const fromKeyboard = !!s.boardForm && 'at' in s.boardForm && !!s.boardForm.at.fromKeyboard
    s.setBoardForm(null)
    const done = s.actOnBoard(command)
    if (fromKeyboard && 'itemNumber' in command) refocusCardAfter(done, command.itemNumber)
  }
}

function EditForm({ item, at }: { item: BoardItem; at: BoardFormAt }) {
  const t = useT()
  const act = useBoardFormAct()
  const [title, setTitle] = useState(item.title)
  const [description, setDescription] = useState(item.description)
  return (
    <BoardSmallForm at={at} head={t('board.form.edit', { number: item.number })} submit={t('board.form.save')} onSubmit={() => act({ op: 'edit', itemNumber: item.number, title, description })}>
      <Field autoFocus aria-label={t('board.new.titleField')} value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea className="field" aria-label={t('board.new.description')} placeholder={t('board.new.description')} value={description} onChange={(e) => setDescription(e.target.value)} />
    </BoardSmallForm>
  )
}

type ReasonKind = 'block' | 'skip' | 'cancel' | 'note'

function reasonCommand(item: BoardItem, kind: ReasonKind, reason: string, stageId: string): BoardCommand {
  if (kind === 'block') return { op: 'set_status', itemNumber: item.number, status: 'blocked', reason }
  if (kind === 'cancel') return { op: 'cancel', itemNumber: item.number, reason }
  if (kind === 'note') return { op: 'note', itemNumber: item.number, outputs: [{ kind: 'text', text: reason }] }
  return { op: 'skip', itemNumber: item.number, stageId, reason }
}

interface ReasonFormProps {
  board: Board
  item: BoardItem
  kind: ReasonKind
  at: BoardFormAt
  stageId?: string | undefined
}

function ReasonForm({ board, item, kind, at, stageId }: ReasonFormProps) {
  const t = useT()
  const act = useBoardFormAct()
  const [reason, setReason] = useState('')
  const stage = (stageId ? boardStageById(board, stageId) : undefined) ?? nextBoardStage(board, item)
  const words = {
    block: { head: t('board.form.block', { number: item.number }), field: t('board.form.blockReason'), go: t('board.form.blockGo') },
    skip: { head: t('board.form.skip', { stage: stage?.name ?? '' }), field: t('board.form.skipReason'), go: t('board.form.skipGo') },
    cancel: { head: t('board.form.cancel', { number: item.number }), field: t('board.form.cancelReason'), go: t('board.form.cancelGo') },
    note: { head: t('board-item.noteForm.head', { stage: stage?.name ?? '' }), field: t('board-item.noteForm.field'), go: t('board-item.noteForm.go') }
  }[kind]
  return (
    <BoardSmallForm at={at} head={words.head} submit={words.go} onSubmit={() => act(reasonCommand(item, kind, reason, stage?.id ?? item.stageId))}>
      <Field autoFocus aria-label={words.field} placeholder={words.field} value={reason} onChange={(e) => setReason(e.target.value)} />
    </BoardSmallForm>
  )
}

function FinishForm({ board, item, toStageId, at }: { board: Board; item: BoardItem; toStageId: string; at: BoardFormAt }) {
  const t = useT()
  const act = useBoardFormAct()
  const [text, setText] = useState('')
  return (
    <BoardSmallForm
      at={at}
      head={t('board.drop.finish', { stage: boardStageName(board, item.stageId) })}
      submit={t('board.form.finishGo')}
      onSubmit={() => act({ op: 'move', itemNumber: item.number, toStageId, outputs: text.trim() ? [{ kind: 'text', text }] : [] })}
    >
      <textarea autoFocus className="field" aria-label={t('board.form.finishOutputs')} placeholder={t('board.form.finishOutputs')} value={text} onChange={(e) => setText(e.target.value)} />
    </BoardSmallForm>
  )
}

function ItemForm({ board, form, item }: { board: Board; form: Exclude<BoardForm, { kind: 'off' }>; item: BoardItem }) {
  const t = useT()
  const act = useBoardFormAct()
  const close = useCloseBoardForm()
  switch (form.kind) {
    case 'edit':
      return <EditForm item={item} at={form.at} />
    case 'finish':
      return <FinishForm board={board} item={item} toStageId={form.toStageId} at={form.at} />
    case 'delete':
      return (
        <ConfirmSheet
          label={t('board.deleteSheet.head', { number: item.number })}
          head={t('board.deleteSheet.head', { number: item.number })}
          body={t('board.deleteSheet.body')}
          danger={{ label: t('common.delete'), run: () => act({ op: 'delete', itemNumber: item.number }) }}
          onClose={close}
        />
      )
    default:
      return <ReasonForm board={board} item={item} kind={form.kind} at={form.at} stageId={form.stageId} />
  }
}

export function BoardForms({ board }: { board: Board }) {
  const t = useT()
  const act = useBoardFormAct()
  const form = useBoard((s) => s.boardForm)
  const close = useCloseBoardForm()
  if (!form) return null
  if (form.kind === 'off')
    return (
      <ConfirmSheet
        label={t('board.offSheet.head')}
        head={t('board.offSheet.head')}
        body={t('board.offSheet.body')}
        danger={{ label: t('board.offSheet.ok'), run: () => act({ op: 'switch', on: false }) }}
        onClose={close}
      />
    )
  const item = boardItemByNumber(board, form.itemNumber)
  return item ? <ItemForm key={`${form.kind}-${item.number}`} board={board} form={form} item={item} /> : null
}
