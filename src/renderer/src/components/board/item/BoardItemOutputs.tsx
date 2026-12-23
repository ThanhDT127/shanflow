// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardItem } from '@shared/protocol'
import { useT } from '../../../i18n'
import { boardThingRows } from './board-item-outputs'
import { useFirst } from './BoardItemFold'
import { BoardItemOutputRow } from './BoardItemOutput'

const SHOWN = 7
const SHOWN_FIRST = 5

export function BoardItemOutputs({ board, item }: { board: Board; item: BoardItem }) {
  const t = useT()
  const [rows, showAll] = useFirst(boardThingRows(board, item), SHOWN_FIRST, SHOWN)
  if (!rows.length) return null
  return (
    <section>
      <h3 className="bdi-sh">{t('board-item.outputs.title')}</h3>
      <ul className="bdi-ol">
        {rows.map((row, i) => (
          <BoardItemOutputRow key={i} itemNumber={item.number} row={row} />
        ))}
      </ul>
      {showAll}
    </section>
  )
}
