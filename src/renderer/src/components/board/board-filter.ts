// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardActor, BoardItem, BoardItemStatus } from '@shared/protocol'
import { boardItemWaitsForUser, boardOpenItems } from '@shared/board/board-read'

export interface BoardFilter {
  readonly review: boolean
  readonly status: BoardItemStatus | null
  readonly typeId: string | null
  readonly holder: string | null
  readonly query: string
}

export const NO_BOARD_FILTER: BoardFilter = { review: false, status: null, typeId: null, holder: null, query: '' }

export const BOARD_USER_KEY = 'user'

export const boardHolderKey = (actor: BoardActor): string => (actor.kind === 'user' ? BOARD_USER_KEY : actor.sessionId)

export const boardFilterCount = (f: BoardFilter): number =>
  [f.review, f.status, f.typeId, f.holder, f.query.trim()].filter(Boolean).length

function matchesQuery(item: BoardItem, query: string): boolean {
  const q = query.trim().toLowerCase()
  return !q || `#${item.number} ${item.title}`.toLowerCase().includes(q)
}

function passes(board: Board, item: BoardItem, f: BoardFilter): boolean {
  if (f.review && !boardItemWaitsForUser(board, item)) return false
  if (f.status && item.status !== f.status) return false
  if (f.typeId && item.typeId !== f.typeId) return false
  if (f.holder && (!item.holder || boardHolderKey(item.holder) !== f.holder)) return false
  return matchesQuery(item, f.query)
}

export const filterBoardItems = (board: Board, items: readonly BoardItem[], f: BoardFilter): BoardItem[] =>
  items.filter((item) => passes(board, item, f))

export function boardHolders(board: Board): BoardActor[] {
  const byKey = new Map<string, BoardActor>()
  for (const item of boardOpenItems(board)) if (item.holder) byKey.set(boardHolderKey(item.holder), item.holder)
  return [...byKey.values()]
}
