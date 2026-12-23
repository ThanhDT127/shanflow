// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { Board, BoardItem } from '@shared/protocol'
import { useT } from '../../../i18n'
import { BoardStatusMark } from '../marks/BoardStatusMark'
import { boardStageRows, splitBoardStageRows, type BoardStageRow } from './board-item-stages'
import { BoardItemFold } from './BoardItemFold'
import { BoardItemStageRow } from './BoardItemStageRow'

function useBehindWords(behind: readonly BoardStageRow[]): string {
  const t = useT()
  const skipped = behind.filter((row) => row.state === 'skipped').length
  const count = behind.length - skipped
  if (!count) return t('board-item.stages.skipped', { count: skipped })
  return skipped ? t('board-item.stages.doneSkipped', { count, skipped }) : t('board-item.stages.done', { count })
}

export function BoardItemStages({ board, item, now, wide }: { board: Board; item: BoardItem; now: number; wide: boolean }) {
  const t = useT()
  const [picked, setPicked] = useState<boolean | null>(null)
  const open = picked ?? wide
  const { behind, ahead } = splitBoardStageRows(boardStageRows(board, item))
  const words = useBehindWords(behind)
  const shown = open ? [...behind, ...ahead] : ahead
  return (
    <section>
      <h3 className="bdi-sh">{t('board-item.stages.title')}</h3>
      <ol className="bdi-line">
        {behind.length > 0 && (
          <li className="bdi-st">
            <BoardStatusMark mark={behind.some((row) => row.state === 'done') ? 'done' : 'skip'} />
            <BoardItemFold open={open} onClick={() => setPicked(!open)}>
              {words}
            </BoardItemFold>
          </li>
        )}
        {shown.map((row) => (
          <BoardItemStageRow key={row.stage.id} board={board} item={item} row={row} now={now} />
        ))}
      </ol>
    </section>
  )
}
