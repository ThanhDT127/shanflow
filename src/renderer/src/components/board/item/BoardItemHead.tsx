// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { Board, BoardItem } from '@shared/protocol'
import { boardItemByNumber } from '@shared/board/board-read'
import { useBoard } from '../board-host'
import { useT } from '../../../i18n'
import { IconButton } from '../../controls'
import type { MenuPos } from '../../sidebar/RailMenu'
import { BoardCardMenu } from '../BoardCardMenu'
import { BoardHeadGlyph } from '../BoardGlyphs'
import { formAt } from '../board-act'

export function BoardItemName({ item }: { item: BoardItem }) {
  return (
    <span className="nm bdi-name">
      <span className="num">#{item.number}</span> {item.title}
    </span>
  )
}

export function BoardItemMore({ board, item }: { board: Board; item: BoardItem }) {
  const t = useT()
  const [pos, setPos] = useState<MenuPos | null>(null)
  return (
    <>
      <IconButton
        variant="ghost"
        small
        className="bd-ib"
        label={t('board-item.more')}
        aria-haspopup="menu"
        aria-expanded={pos !== null}
        onClick={(e) => setPos(pos ? null : formAt(e.currentTarget, e.detail === 0))}
      >
        <BoardHeadGlyph kind="more" />
      </IconButton>
      {pos && <BoardCardMenu board={board} item={item} pos={pos} onClose={() => setPos(null)} />}
    </>
  )
}

export function BoardItemHeadTitle({ board, itemNumber }: { board: Board; itemNumber: number }) {
  const item = boardItemByNumber(board, itemNumber)
  return item ? <BoardItemName item={item} /> : null
}

export function BoardItemHeadActions({ board, itemNumber }: { board: Board; itemNumber: number }) {
  const item = boardItemByNumber(board, itemNumber)
  return item ? <BoardItemMore board={board} item={item} /> : null
}

export function BoardItemPaneHead({ board, item }: { board: Board; item: BoardItem }) {
  const t = useT()
  const openBoardItem = useBoard((s) => s.openBoardItem)
  return (
    <div className="bdi-head">
      <BoardItemName item={item} />
      <BoardItemMore board={board} item={item} />
      <IconButton variant="ghost" small className="bd-ib" label={t('board-item.close')} onClick={() => openBoardItem(null)}>
        <BoardHeadGlyph kind="x" />
      </IconButton>
    </div>
  )
}
