// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardHistoryLine } from '@shared/protocol'

export interface BoardStore {
  load(projectId: string): Board
  save(projectId: string, board: Board): void
  appendHistory(projectId: string, lines: readonly BoardHistoryLine[]): void
  readHistory(projectId: string, itemId: string, limit?: number): BoardHistoryLine[]
}
