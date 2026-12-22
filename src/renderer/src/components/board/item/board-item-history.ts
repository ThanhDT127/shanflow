// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardHistoryLine } from '@shared/protocol'

export const BOARD_HISTORY_SHOWN = 6
export const BOARD_HISTORY_LIMIT = 200

export interface BoardHistoryRows {
  rows: BoardHistoryLine[]
  total: number
}

export function boardHistoryRows(lines: readonly BoardHistoryLine[], all: boolean): BoardHistoryRows {
  return { rows: all ? [...lines] : lines.slice(0, BOARD_HISTORY_SHOWN), total: lines.length }
}
