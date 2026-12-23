// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardActor, BoardItem, BoardStage, BoardStageRecord } from '@shared/protocol'
import { boardReviewOn, boardStageIndex, boardStageRecord, boardStagesForItem, boardStagesShown } from '@shared/board/board-read'

export type BoardStageRowState = 'done' | 'current' | 'skipped' | 'later'

export interface BoardStageRow {
  stage: BoardStage
  state: BoardStageRowState
  record: BoardStageRecord
  used: boolean
  review: boolean
}

function stageState(board: Board, item: BoardItem, stage: BoardStage): BoardStageRowState {
  if (boardStageRecord(item, stage.id).skipped) return 'skipped'
  if (item.closed?.kind === 'done') return 'done'
  const at = boardStageIndex(board, stage.id)
  const current = boardStageIndex(board, item.stageId)
  if (at < current) return 'done'
  return at === current ? 'current' : 'later'
}

export function boardStageRows(board: Board, item: BoardItem): BoardStageRow[] {
  const used = boardStagesForItem(board, item)
  return boardStagesShown(board, item).map((stage) => ({
    stage,
    state: stageState(board, item, stage),
    record: boardStageRecord(item, stage.id),
    used: used.includes(stage),
    review: used.includes(stage) && boardReviewOn(board, item, stage.id)
  }))
}

export interface BoardStageQuote {
  did: 'sentBack' | 'replied'
  by: BoardActor
  at: number
  words: string
}

export function boardStageQuotes({ sentBack, replies = [] }: BoardStageRecord): BoardStageQuote[] {
  const quotes: BoardStageQuote[] = [
    ...sentBack.map(({ by, at, comment }) => ({ did: 'sentBack' as const, by, at, words: comment })),
    ...replies.map(({ by, at, text }) => ({ did: 'replied' as const, by, at, words: text }))
  ]
  return quotes.sort((a, b) => a.at - b.at)
}

export function splitBoardStageRows(rows: BoardStageRow[]): { behind: BoardStageRow[]; ahead: BoardStageRow[] } {
  const at = rows.findIndex((row) => row.state === 'current' || row.state === 'later')
  return at < 0 ? { behind: rows, ahead: [] } : { behind: rows.slice(0, at), ahead: rows.slice(at) }
}
