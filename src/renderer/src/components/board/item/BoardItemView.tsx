// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect, useRef, useState } from 'react'
import type { Board, BoardItem } from '@shared/protocol'
import { boardItemByNumber } from '@shared/board/board-read'
import { useT } from '../../../i18n'
import { relTime } from '../../lib/rel-time'
import { useNow } from '../../lib/useNow'
import { boardItemMeta } from './board-item-facts'
import { BoardItemPaneHead } from './BoardItemHead'
import { BoardItemHistory } from './BoardItemHistory'
import { BoardItemLinks } from './BoardItemLinks'
import { BoardItemReview } from './BoardItemReview'
import { BoardItemStages } from './BoardItemStages'
import { BoardItemWho } from './BoardItemWho'

export interface BoardItemViewProps {
  board: Board
  itemNumber: number
  beside?: boolean | undefined
}

function Meta({ board, item, now }: { board: Board; item: BoardItem; now: number }) {
  const t = useT()
  const meta = boardItemMeta(board, item)
  const parts = [meta.typeName, meta.madeBy && t('board-item.meta.madeBy', { name: meta.madeBy }), relTime(meta.at, now)]
  return <div className="bdi-meta">{parts.filter(Boolean).join(' · ')}</div>
}

function Description({ text }: { text: string }) {
  const t = useT()
  const ref = useRef<HTMLParagraphElement>(null)
  const [long, setLong] = useState(false)
  const [open, setOpen] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (el && !open) setLong(el.scrollHeight > el.clientHeight + 1)
  }, [text, open])
  if (!text) return null
  return (
    <div className="bdi-desc">
      <p ref={ref} className={open ? 'open' : undefined}>
        {text}
      </p>
      {(long || open) && (
        <button className="bdi-fold" aria-expanded={open} onClick={() => setOpen(!open)}>
          {t(open ? 'board-item.desc.less' : 'board-item.desc.more')}
        </button>
      )}
    </div>
  )
}

export function BoardItemView({ board, itemNumber, beside = false }: BoardItemViewProps) {
  const t = useT()
  const now = useNow()
  const item = boardItemByNumber(board, itemNumber)
  if (!item) return null
  return (
    <div className="bdi" role="region" aria-label={t('board-item.label', { number: item.number })}>
      {beside && <BoardItemPaneHead board={board} item={item} />}
      <div className="bdi-scroll" key={item.number}>
        <div className="bdi-body">
          <Meta board={board} item={item} now={now} />
          <BoardItemWho item={item} />
          <Description text={item.description} />
          <BoardItemReview board={board} item={item} />
          <BoardItemStages board={board} item={item} now={now} />
          <BoardItemLinks item={item} />
          <BoardItemHistory item={item} now={now} />
        </div>
      </div>
    </div>
  )
}
