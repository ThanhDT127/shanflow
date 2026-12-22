// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { Board, BoardItem } from '@shared/protocol'
import { useBoard } from '../board-host'
import { useT } from '../../../i18n'
import { Button } from '../../controls'
import { isCmdOrCtrl } from '../../lib/keyboard'
import { boardItemReviewState } from './board-item-facts'

const SEND_KEYS = { key: 'Enter', accel: true }

function SendBackField({ item, tip, onDone }: { item: BoardItem; tip: string; onDone: () => void }) {
  const t = useT()
  const actOnBoard = useBoard((s) => s.actOnBoard)
  const [comment, setComment] = useState('')
  const ready = comment.trim().length > 0
  const send = async (): Promise<void> => {
    if (ready && (await actOnBoard({ op: 'send_back', itemNumber: item.number, comment }))) onDone()
  }
  return (
    <div className="bdi-sendback">
      <textarea
        autoFocus
        className="field"
        aria-label={t('board-item.review.field')}
        placeholder={t('board-item.review.field')}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && isCmdOrCtrl(e)) {
            e.preventDefault()
            void send()
          } else if (e.key === 'Escape') {
            e.preventDefault()
            onDone()
          }
        }}
      />
      <div className="bdi-row">
        <Button onClick={onDone}>{t('common.cancel')}</Button>
        <Button variant="primary" disabled={!ready} tip={tip} keys={SEND_KEYS} onClick={() => void send()}>
          {t('board-item.review.sendBack')}
        </Button>
      </div>
    </div>
  )
}

export function BoardItemReview({ board, item }: { board: Board; item: BoardItem }) {
  const t = useT()
  const actOnBoard = useBoard((s) => s.actOnBoard)
  const [sending, setSending] = useState(false)
  const review = boardItemReviewState(board, item)
  if (review.kind === 'none') return null
  if (review.kind === 'session') return <div className="bdi-quiet">{t('board-item.review.bySession', { name: review.reviewer })}</div>
  const tell = review.tell
  const sendTip = tell ? t('board-item.review.sendBackTell', { name: tell }) : undefined
  return (
    <div className={`bdi-rev${sending ? ' sending' : ''}`}>
      <div className="bdi-revtop">
        <span className="bd-ring" />
        <span className="bdi-revw">{t('board-item.review.waiting', { stage: review.stageName })}</span>
        {!sending && (
          <span className="bdi-revacts">
            <Button variant="default" tip={sendTip} onClick={() => setSending(true)}>
              {t('board-item.review.sendBack')}
            </Button>
            <Button
              variant="primary"
              tip={tell ? t('board-item.review.approveTell', { name: tell }) : undefined}
              onClick={() => void actOnBoard({ op: 'approve', itemNumber: item.number })}
            >
              {t('board-item.review.approve')}
            </Button>
          </span>
        )}
      </div>
      {sending && <SendBackField item={item} tip={sendTip ?? t('board-item.review.sendBack')} onDone={() => setSending(false)} />}
    </div>
  )
}
