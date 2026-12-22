// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardItem, BoardStage, BoardStageRecord } from '@shared/protocol'
import {
  boardItemReviewer,
  boardItemWaitsForUser,
  boardReviewOn,
  boardStageIndex,
  boardStageRecord,
  boardStagesForItem
} from '@shared/board/board-read'

export type BoardStageRowState = 'done' | 'current' | 'skipped' | 'later'

export interface BoardStageRow {
  stage: BoardStage
  state: BoardStageRowState
  record: BoardStageRecord
  review: boolean
  noteOpen: boolean
}

export type BoardCurrentWord =
  | { kind: 'waiting' }
  | { kind: 'review'; reviewer: string }
  | { kind: 'blocked'; reason: string }
  | { kind: 'status'; status: 'todo' | 'in_progress' }

function stageState(board: Board, item: BoardItem, stage: BoardStage): BoardStageRowState {
  if (boardStageRecord(item, stage.id).skipped) return 'skipped'
  if (item.closed?.kind === 'done') return 'done'
  const at = boardStageIndex(board, stage.id)
  const current = boardStageIndex(board, item.stageId)
  if (at < current) return 'done'
  return at === current ? 'current' : 'later'
}

export function boardStageRows(board: Board, item: BoardItem): BoardStageRow[] {
  return boardStagesForItem(board, item).map((stage) => {
    const state = stageState(board, item, stage)
    return {
      stage,
      state,
      record: boardStageRecord(item, stage.id),
      review: boardReviewOn(board, item, stage.id),
      noteOpen: state === 'current' || (!!item.closed && state === 'done')
    }
  })
}

export function boardCurrentWord(board: Board, item: BoardItem): BoardCurrentWord {
  switch (item.status) {
    case 'in_review': {
      if (boardItemWaitsForUser(board, item)) return { kind: 'waiting' }
      const reviewer = boardItemReviewer(board, item)
      return { kind: 'review', reviewer: reviewer.kind === 'session' ? reviewer.name : '' }
    }
    case 'blocked':
      return { kind: 'blocked', reason: item.blockedReason ?? '' }
    case 'todo':
    case 'in_progress':
      return { kind: 'status', status: item.status }
  }
}
