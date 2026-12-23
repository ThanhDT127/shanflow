// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardItem } from '@shared/protocol'
import { boardItemWaitsForUser, boardItemsWaitingForUser, boardOpenItems } from '@shared/board/board-read'

export const boardReviewCount = (board: Board): number => (board.on ? boardItemsWaitingForUser(board).length : 0)

export function boardPickerItems(board: Board): BoardItem[] {
  const open = boardOpenItems(board)
  const waiting = open.filter((item) => boardItemWaitsForUser(board, item))
  return [...waiting, ...open.filter((item) => !boardItemWaitsForUser(board, item))]
}
