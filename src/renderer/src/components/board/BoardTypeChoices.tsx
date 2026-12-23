// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardItem } from '@shared/protocol'
import { Tick } from '../sidebar/menu-glyphs'
import type { MenuPos } from '../sidebar/RailMenu'
import { refocusCardAfter } from './board-act'
import { BOARD_BUG_TYPE } from './board-cards'
import { useBoard } from './board-host'
import { BoardBugGlyph } from './BoardGlyphs'

export interface BoardTypeChoicesProps {
  board: Board
  item: BoardItem
  pos: MenuPos
  onClose: () => void
}

export function BoardTypeChoices({ board, item, pos, onClose }: BoardTypeChoicesProps) {
  const actOnBoard = useBoard((s) => s.actOnBoard)
  const pick = (typeId: string): void => {
    onClose()
    if (typeId === item.typeId) return
    const done = actOnBoard({ op: 'edit', itemNumber: item.number, typeId })
    if (pos.fromKeyboard) refocusCardAfter(done, item.number)
  }
  return board.types.map(({ id, name }) => (
    <button key={id} role="menuitemradio" aria-checked={id === item.typeId} onClick={() => pick(id)}>
      <span className="bd-tslot">{id === BOARD_BUG_TYPE && <BoardBugGlyph />}</span>
      <span className="bd-mname">{name}</span>
      <Tick on={id === item.typeId} />
    </button>
  ))
}
