// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardItem } from '@shared/protocol'
import type { BoardFormAt } from '../../store/slices/board-surface'
import { trace } from '../lib/trace'
import { boardBeforeNumber, boardDropAt, type BoardDrop } from './board-moves'
import type { BoardSurface } from './board-host'

const log = trace('board')

export const formAt = (el: Element, fromKeyboard = false): BoardFormAt => {
  const r = el.getBoundingClientRect()
  return { x: r.left, y: r.bottom, fromKeyboard }
}

export function refocusCardAfter(done: Promise<unknown>, itemNumber: number): void {
  void done.then(() =>
    setTimeout(() => {
      const now = document.activeElement
      if (!now || now === document.body) document.querySelector<HTMLElement>(`.bd-card[data-n="${itemNumber}"]`)?.focus()
    }, 0)
  )
}

export interface BoardCardMove {
  readonly stageId: string
  readonly at: BoardFormAt
}

export function moveBoardCard(s: BoardSurface, board: Board, item: BoardItem, { stageId: toStageId, at }: BoardCardMove): void {
  const drop: BoardDrop = boardDropAt(board, item, toStageId)
  log('move', { itemNumber: item.number, toStageId, drop: drop.kind })
  if (drop.kind === 'reorder') return
  if (drop.kind === 'finish') return s.setBoardForm({ kind: 'finish', itemNumber: item.number, toStageId, at })
  const done = s.actOnBoard({ op: 'move', itemNumber: item.number, toStageId })
  if (at.fromKeyboard) refocusCardAfter(done, item.number)
}

export function dropBoardCard(s: BoardSurface, board: Board, item: BoardItem, to: BoardCardMove & { items: BoardItem[]; index: number }): void {
  const drop = boardDropAt(board, item, to.stageId)
  if (drop.kind === 'refused') return
  if (drop.kind !== 'reorder') return moveBoardCard(s, board, item, to)
  if (to.items.findIndex((i) => i.number === item.number) === to.index) return
  const beforeNumber = boardBeforeNumber(to.items, item.number, to.index)
  void s.actOnBoard({ op: 'reorder', itemNumber: item.number, beforeNumber })
}
