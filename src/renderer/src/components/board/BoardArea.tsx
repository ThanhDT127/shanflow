// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect, useRef, useState } from 'react'
import type { Board } from '@shared/protocol'
import { boardItemByNumber, boardOpenItems } from '@shared/board/board-read'
import { layoutRect } from '../../fontScale'
import type { MenuPos } from '../sidebar/RailMenu'
import { boardShapeFor, boardStageGroups, type BoardShape } from './board-cards'
import { filterBoardItems } from './board-filter'
import { onBoardAreaKey, onBoardCardKey } from './board-keys'
import { BoardCardMenu } from './BoardCardMenu'
import { BoardDoneList } from './BoardDoneList'
import { BoardColumns, BoardList } from './BoardStages'
import { useBoardDrag } from './useBoardDrag'
import { useBoard, useBoardHost } from './board-host'
import { useCardMotion } from './useCardMotion'

function useBoardShape(ref: React.RefObject<HTMLElement | null>, guess: BoardShape): BoardShape {
  const [shape, setShape] = useState(guess)
  useLayoutEffect(() => {
    const el = ref.current!
    const measure = (): void => {
      const w = layoutRect(el).width
      if (w > 0) setShape(boardShapeFor(w))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return shape
}

const cardOf = (e: React.SyntheticEvent): HTMLElement | null => (e.target as Element).closest<HTMLElement>('.bd-card[data-n]')

function StagesView({ board, shape }: { board: Board; shape: BoardShape }) {
  const host = useBoardHost()
  const filter = useBoard((s) => s.boardFilter)
  const groups = boardStageGroups(board, filterBoardItems(board, boardOpenItems(board), filter))
  const drag = useBoardDrag(board, shape)
  const Shape = shape === 'columns' ? BoardColumns : BoardList
  return (
    <div className="bd-stages" onKeyDown={(e) => onBoardCardKey(e, { surface: host.store.getState(), board, groups, shape })}>
      <Shape board={board} groups={groups} drag={drag} />
    </div>
  )
}

export function BoardArea({ board, guess = 'list' }: { board: Board; guess?: BoardShape }) {
  const ref = useRef<HTMLDivElement>(null)
  const shape = useBoardShape(ref, guess)
  const view = useBoard((s) => s.boardView)
  const host = useBoardHost()
  const openBoardItem = useBoard((s) => s.openBoardItem)
  const [menu, setMenu] = useState<{ itemNumber: number; pos: MenuPos } | null>(null)
  const menuItem = menu && boardItemByNumber(board, menu.itemNumber)
  useCardMotion(ref, board.items)
  return (
    <div
      ref={ref}
      className={`bd-area ${shape}`}
      onClick={(e) => {
        const card = cardOf(e)
        if (card) openBoardItem(Number(card.dataset['n']))
      }}
      onKeyDown={(e) => onBoardAreaKey(e, host.store.getState(), view === 'done', (itemNumber, pos) => setMenu({ itemNumber, pos }))}
      onContextMenu={(e) => {
        const card = cardOf(e)
        if (!card) return
        e.preventDefault()
        setMenu({ itemNumber: Number(card.dataset['n']), pos: { x: e.clientX, y: e.clientY } })
      }}
    >
      {view === 'done' ? <BoardDoneList board={board} /> : <StagesView board={board} shape={shape} />}
      {menuItem && <BoardCardMenu board={board} item={menuItem} pos={menu.pos} onClose={() => setMenu(null)} />}
    </div>
  )
}
