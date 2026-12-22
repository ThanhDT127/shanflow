// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardActor, BoardCommand, BoardItem } from '@shared/protocol'
import {
  boardItemReviewer,
  boardItemWaitsForUser,
  boardStageName,
  boardStageRecord,
  boardTypeOf,
  sameBoardActor
} from '@shared/board/board-read'

export interface BoardItemMeta {
  typeName: string
  madeBy?: string | undefined
  at: number
}

export type BoardItemReviewState =
  | { kind: 'waiting'; stageName: string; tell: string | undefined }
  | { kind: 'session'; reviewer: string }
  | { kind: 'none' }

export function boardItemMeta(board: Board, item: BoardItem): BoardItemMeta {
  const madeBy = item.createdBy.kind === 'session' ? item.createdBy.name : undefined
  return { typeName: boardTypeOf(board, item)?.name ?? item.typeId, madeBy, at: item.createdAt }
}

export function boardItemReviewState(board: Board, item: BoardItem): BoardItemReviewState {
  if (item.closed || item.status !== 'in_review') return { kind: 'none' }
  if (boardItemWaitsForUser(board, item)) {
    const finishedBy = boardStageRecord(item, item.stageId).finishedBy
    const tell = finishedBy?.kind === 'session' ? finishedBy.name : undefined
    return { kind: 'waiting', stageName: boardStageName(board, item.stageId), tell }
  }
  const reviewer = boardItemReviewer(board, item)
  return { kind: 'session', reviewer: reviewer.kind === 'session' ? reviewer.name : '' }
}

export function boardHolderCommand(item: BoardItem, pick: BoardActor | null): BoardCommand | null {
  const itemNumber = item.number
  const holder = item.holder
  if (pick && holder && sameBoardActor(pick, holder)) return null
  if (!pick && !holder) return null
  if (pick?.kind === 'user' && !holder) return { op: 'take', itemNumber }
  if (!pick && holder?.kind === 'user') return { op: 'give_up', itemNumber }
  return { op: 'assign', itemNumber, holder: pick }
}
