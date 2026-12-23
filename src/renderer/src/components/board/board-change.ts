// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardChange, BoardItem } from '@shared/protocol'
import { assertNever } from '../lib/assertNever'

function withItemAt(items: readonly BoardItem[], item: BoardItem, index: number): BoardItem[] {
  const rest = items.filter((it) => it.id !== item.id)
  return [...rest.slice(0, index), item, ...rest.slice(index)]
}

function withReplaced(items: readonly BoardItem[], replaced: readonly BoardItem[]): BoardItem[] {
  const byId = new Map(replaced.map((it) => [it.id, it]))
  return items.map((it) => byId.get(it.id) ?? it)
}

export function boardWithChange(board: Board, change: BoardChange): Board {
  switch (change.kind) {
    case 'item':
      return {
        ...board,
        nextNumber: Math.max(board.nextNumber, change.item.number + 1),
        items: withItemAt(board.items, change.item, change.index)
      }
    case 'removed':
      return { ...board, items: board.items.filter((it) => it.id !== change.itemId) }
    case 'config':
      return { ...board, ...change.config, items: withReplaced(board.items, change.items) }
    case 'topics':
      return { ...board, topics: change.topics, items: withReplaced(board.items, change.items) }
    case 'folds':
      return { ...board, foldedRows: change.foldedRows }
    default:
      return assertNever(change)
  }
}

export function openItemAfterChange(board: Board, change: BoardChange, open: number | null): number | null {
  if (open === null || change.kind !== 'removed') return open
  return board.items.some((it) => it.id === change.itemId && it.number === open) ? null : open
}
