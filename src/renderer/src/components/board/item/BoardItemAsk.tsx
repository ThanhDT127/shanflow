// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState, type ReactNode } from 'react'
import type { BoardCommand, BoardItem, BoardRefusal } from '@shared/protocol'
import { boardItemByNumber } from '@shared/board/board-read'
import { useT } from '../../../i18n'
import { Button } from '../../controls'
import { isCmdOrCtrl, isComposing } from '../../lib/keyboard'
import { useBoard, useBoardHost } from '../board-host'
import { boardItemDraft, keepBoardItemDraft, useBoardItemDraft } from './board-item-draft'
import { focusItemPage } from './BoardItemRemove'

const SEND_KEYS = { key: 'Enter', accel: true }

type AskState = 'new' | 'open' | 'closed'

interface FieldProps {
  item: BoardItem
  draftKey: string
  ask: string
  send: string
  tip?: string | undefined
  over?: string | undefined
  command: (words: string, seen: BoardItem) => BoardCommand
}

function Field({ item, draftKey, ask, send, tip = send, over, command, opened, onClose }: FieldProps & { opened: boolean; onClose: (to: AskState) => void }) {
  const t = useT()
  const host = useBoardHost()
  const askBoard = useBoard((s) => s.askBoard)
  const [refused, setRefused] = useState<BoardRefusal>()
  const { words, seen } = useBoardItemDraft(draftKey) ?? { words: '', seen: item }
  const ready = !over && words.trim().length > 0
  const why = over ?? (refused?.reason === 'block_changed' ? t('board-item.reply.blockedAgain') : refused?.message)
  const submit = async (from: HTMLElement): Promise<void> => {
    if (!ready) return
    const page = from.closest<HTMLElement>('.bdi')!
    const result = await askBoard(command(words, seen))
    if (result?.ok) {
      focusItemPage(page)
      return onClose('new')
    }
    setRefused(result?.refusal)
    const draft = boardItemDraft(draftKey)
    const latest = boardItemByNumber(host.board()!, item.number)
    if (draft && latest?.blockedBy) keepBoardItemDraft(draftKey, { ...draft, seen: latest })
  }
  return (
    <div
      className="bdi-field"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || isComposing(e)) return
        e.preventDefault()
        onClose('closed')
      }}
    >
      <textarea
        autoFocus={opened}
        className="field"
        aria-label={ask}
        placeholder={ask}
        value={words}
        onChange={(e) => {
          setRefused(undefined)
          keepBoardItemDraft(draftKey, { words: e.target.value, seen: words ? seen : item })
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || !isCmdOrCtrl(e)) return
          e.preventDefault()
          void submit(e.currentTarget)
        }}
      />
      {why && (
        <p className="bdi-cant" role="status">
          {why}
        </p>
      )}
      <div className="bdi-row">
        <Button onClick={() => onClose('closed')}>{t('common.cancel')}</Button>
        <Button variant="primary" disabled={!ready} tip={tip} keys={SEND_KEYS} onClick={(e) => void submit(e.currentTarget)}>
          {send}
        </Button>
      </div>
    </div>
  )
}

export interface BoardItemAskProps extends FieldProps {
  open: string
  children?: ReactNode
}

export function BoardItemAsk({ open, children, ...field }: BoardItemAskProps) {
  const [is, setIs] = useState<AskState>('new')
  const written = useBoardItemDraft(field.draftKey) !== undefined
  const close = (to: AskState): void => {
    keepBoardItemDraft(field.draftKey, undefined)
    setIs(to)
  }
  if (is === 'open' || written) return <Field {...field} opened={is === 'open'} onClose={close} />
  return (
    <div className="bdi-acts">
      <Button variant="default" autoFocus={is === 'closed'} tip={field.tip} onClick={() => setIs('open')}>
        {open}
      </Button>
      {children}
    </div>
  )
}
