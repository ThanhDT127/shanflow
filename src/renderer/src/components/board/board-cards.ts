// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardItem, BoardStage } from '@shared/protocol'
import { boardItemReviewer, boardStageById, boardStageRecord, boardTypeOf } from '@shared/board/board-read'
import { boardItemMark, type BoardMark } from './marks/board-mark'

export const BOARD_COLUMNS_FROM = 600

export type BoardShape = 'list' | 'columns'

export const boardShapeFor = (width: number): BoardShape => (width >= BOARD_COLUMNS_FROM ? 'columns' : 'list')

export interface BoardStageGroup {
  readonly stage: BoardStage
  readonly items: BoardItem[]
}

export function boardStageGroups(board: Board, items: readonly BoardItem[]): BoardStageGroup[] {
  return board.stages.map((stage) => ({ stage, items: items.filter((i) => !i.closed && i.stageId === stage.id) }))
}

export interface BoardCardMark {
  readonly mark: BoardMark
  readonly live: boolean
}

export const boardCardMark = (board: Board, item: BoardItem, holderRunning: boolean): BoardCardMark => ({
  mark: boardItemMark(board, item),
  live: holderRunning && !item.closed && item.status === 'in_progress'
})

export type BoardCardNote =
  | { kind: 'waiting' }
  | { kind: 'review'; reviewer: string }
  | { kind: 'blocked'; reason: string }
  | { kind: 'sent_back'; comment: string }
  | { kind: 'cancelled'; reason: string }

function reviewNote(board: Board, item: BoardItem): BoardCardNote {
  const reviewer = boardItemReviewer(board, item)
  return reviewer.kind === 'session' ? { kind: 'review', reviewer: reviewer.name } : { kind: 'waiting' }
}

export function boardCardNote(board: Board, item: BoardItem): BoardCardNote | null {
  if (item.closed) return item.closed.reason ? { kind: 'cancelled', reason: item.closed.reason } : null
  if (item.status === 'in_review') return reviewNote(board, item)
  if (item.status === 'blocked') return { kind: 'blocked', reason: item.blockedReason ?? '' }
  const sent = boardStageRecord(item, item.stageId).sentBack.at(-1)
  return sent ? { kind: 'sent_back', comment: sent.comment } : null
}

export type BoardTypeTag = { kind: 'default' } | { kind: 'bug' } | { kind: 'named'; name: string }

export function boardTypeTag(board: Board, item: BoardItem): BoardTypeTag {
  if (item.typeId === board.types[0]?.id) return { kind: 'default' }
  if (item.typeId === 'bug') return { kind: 'bug' }
  return { kind: 'named', name: boardTypeOf(board, item)?.name ?? item.typeId }
}
