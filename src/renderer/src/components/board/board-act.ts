// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardCommand, BoardItem } from '@shared/protocol'
import { boardItemsByStage } from '@shared/board/board-read'
import type { BoardFormAt } from '../../store/slices/board-surface'
import { trace } from '../lib/trace'
import { NO_BOARD_FILTER } from './board-filter'
import { boardBeforeNumber, boardDropAt, boardTopicCommand, type BoardDrop, type BoardPlace } from './board-moves'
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

export function openBoardTopic(s: BoardSurface, topicId: string): void {
  s.openBoardItem(null)
  s.setBoardView('board')
  s.setBoardFilter({ topicId })
}

export function openBoardTopicUnfiltered(s: BoardSurface, topicId: string): void {
  s.setBoardFilter(NO_BOARD_FILTER)
  openBoardTopic(s, topicId)
}

export async function moveThenTopic(s: BoardSurface, move: BoardCommand, topic: BoardCommand | null): Promise<boolean> {
  const moved = await s.actOnBoard(move)
  return moved && topic ? s.actOnBoard(topic) : moved
}

export interface BoardCardMove extends BoardPlace {
  readonly at: BoardFormAt
}

export function moveBoardCard(s: BoardSurface, board: Board, item: BoardItem, { stageId: toStageId, topicId, at }: BoardCardMove): void {
  const drop: BoardDrop = boardDropAt(board, item, toStageId)
  log('move', { itemNumber: item.number, toStageId, drop: drop.kind })
  if (drop.kind === 'reorder') return
  if (drop.kind === 'finish') return s.setBoardForm({ kind: 'finish', itemNumber: item.number, toStageId, toTopicId: topicId, at })
  const done = moveThenTopic(s, { op: 'move', itemNumber: item.number, toStageId }, boardTopicCommand(item, topicId))
  if (at.fromKeyboard) refocusCardAfter(done, item.number)
}

export function dropBoardCard(s: BoardSurface, board: Board, item: BoardItem, to: BoardCardMove & { items: BoardItem[]; index: number }): void {
  const drop = boardDropAt(board, item, to.stageId)
  if (drop.kind === 'refused') return
  if (drop.kind !== 'reorder') return moveBoardCard(s, board, item, to)
  const topic = boardTopicCommand(item, to.topicId)
  if (topic) return void s.actOnBoard(topic)
  if (to.items.findIndex((i) => i.number === item.number) === to.index) return
  const beforeNumber = boardBeforeNumber(to.items, item.number, to.index, boardItemsByStage(board)[item.stageId])
  void s.actOnBoard({ op: 'reorder', itemNumber: item.number, beforeNumber })
}
