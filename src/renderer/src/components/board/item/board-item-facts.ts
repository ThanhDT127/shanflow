// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardActor, BoardItem, BoardItemStatus } from '@shared/protocol'
import { boardItemReviewer, boardItemWaitsForUser, boardStageRecord } from '@shared/board/board-read'

export interface BoardNow {
  is: BoardItemStatus | 'waiting'
  who: BoardActor | undefined
}

export function boardItemNow(board: Board, item: BoardItem): BoardNow {
  if (item.status === 'blocked') return { is: 'blocked', who: item.blockedBy ?? item.holder }
  if (item.status !== 'in_review') return { is: item.status, who: item.holder }
  if (!boardItemWaitsForUser(board, item)) return { is: 'in_review', who: boardItemReviewer(board, item) }
  return { is: 'waiting', who: boardStageRecord(item, item.stageId).finishedBy }
}
