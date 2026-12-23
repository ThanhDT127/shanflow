// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardItem } from '@shared/protocol'
import { boardItemWaitsForUser, boardShownStatus, type BoardShownStatus } from '@shared/board/board-read'
import { boardPickerItems } from '../../store/board-selectors'

export type BoardItemState = BoardShownStatus | 'waiting'

export function boardItemState(board: Board, item: BoardItem): BoardItemState {
  return boardItemWaitsForUser(board, item) ? 'waiting' : boardShownStatus(item)
}

const matches = (item: BoardItem, q: string): boolean =>
  /^\d+$/.test(q) ? String(item.number).startsWith(q) : item.title.toLowerCase().includes(q)

export function boardPickRows(board: Board, query: string): BoardItem[] {
  const q = query.trim().toLowerCase()
  const rows = boardPickerItems(board)
  return q ? rows.filter((item) => matches(item, q)) : rows
}
