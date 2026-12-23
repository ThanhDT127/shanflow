// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { Board, BoardItem } from '@shared/protocol'
import { boardTypeOf } from '@shared/board/board-read'
import { useT } from '../../../i18n'
import { RailMenu, type MenuPos } from '../../sidebar/RailMenu'
import { formAt } from '../board-act'
import { BOARD_BUG_TYPE } from '../board-cards'
import { BoardBugGlyph, BoardHeadGlyph } from '../BoardGlyphs'
import { BoardTypeChoices } from '../BoardTypeChoices'

export function BoardItemType({ board, item }: { board: Board; item: BoardItem }) {
  const t = useT()
  const [pos, setPos] = useState<MenuPos | null>(null)
  const name = boardTypeOf(board, item)?.name ?? item.typeId
  if (item.closed || item.hold) return <span>{name}</span>
  const close = (): void => setPos(null)
  return (
    <>
      <button
        className="bdi-type"
        data-tip={t('board-item.type.change')}
        aria-haspopup="menu"
        aria-expanded={pos !== null}
        onClick={(e) => setPos(pos ? null : formAt(e.currentTarget, e.detail === 0))}
      >
        {item.typeId === BOARD_BUG_TYPE && <BoardBugGlyph />}
        {name}
        <BoardHeadGlyph kind="chevron" />
      </button>
      {pos && (
        <RailMenu pos={pos} onClose={close} className="ctx-menu bd-menu">
          <BoardTypeChoices board={board} item={item} pos={pos} onClose={close} />
        </RailMenu>
      )}
    </>
  )
}
