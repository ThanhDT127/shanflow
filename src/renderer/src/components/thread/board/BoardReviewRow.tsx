// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardReviewNote } from '@shared/protocol'
import type { MessageKey } from '@shared/i18n'
import { useT, type T } from '../../../i18n'
import { richT } from '../../../i18n/rich'
import { FactDot } from '../../lib/FactDot'
import { BoardItemChip } from './BoardItemChip'
import { BoardGlyph } from './board-glyph'

function reviewKey(note: BoardReviewNote): MessageKey {
  const byYou = note.by.kind === 'user'
  if (note.verdict === 'replied') return 'thread.board.review.youReplied'
  if (note.verdict === 'approved') return byYou ? 'thread.board.review.youApproved' : 'thread.board.review.approved'
  return byYou ? 'thread.board.review.youSentBack' : 'thread.board.review.sentBack'
}

function whereNow(t: T, note: BoardReviewNote): string {
  if (note.verdict === 'replied') return t('thread.board.review.carriesOn')
  if (note.verdict === 'sent_back') return t('thread.board.review.backInProgress')
  return note.nextStage ? t('thread.board.review.nowIn', { stage: note.nextStage }) : t('thread.board.review.done')
}

export function BoardReviewRow({ id, note }: { id: string; note: BoardReviewNote }) {
  const t = useT()
  const name = note.by.kind === 'session' ? note.by.name : ''
  return (
    <div className="turn bdt-review" data-turn-id={id}>
      <BoardGlyph />
      <div className="bdt-review-body">
        <span>{richT(t, reviewKey(note), { item: <BoardItemChip itemNumber={note.itemNumber} /> }, { stage: note.stageName, name })}</span>
        <FactDot />
        <span className="bdt-tail">{whereNow(t, note)}</span>
        {note.comment && (
          <div className="bdt-quote">
            <p>{note.comment}</p>
          </div>
        )}
      </div>
    </div>
  )
}
