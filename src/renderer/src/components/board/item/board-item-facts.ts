// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardActor, BoardItem } from '@shared/protocol'
import type { MessageKey } from '@shared/i18n'
import { boardItemReviewer, boardItemWaitsForUser, boardStageRecord, type BoardShownStatus } from '@shared/board/board-read'

export interface BoardNow {
  is: BoardShownStatus | 'waiting'
  who: BoardActor | undefined
  since?: number | undefined
  why?: string | undefined
}

export function boardItemNow(board: Board, item: BoardItem): BoardNow {
  const { hold, status, statusAt: since } = item
  if (hold) return { is: 'on_hold', who: hold.by, since: hold.at, why: hold.reason }
  if (status === 'blocked') return { is: status, who: item.blockedBy ?? item.holder, since, why: item.blockedReason }
  if (status !== 'in_review') return { is: status, who: item.holder, since }
  if (!boardItemWaitsForUser(board, item)) return { is: status, who: boardItemReviewer(board, item), since }
  return { is: 'waiting', who: boardStageRecord(item, item.stageId).finishedBy, since }
}

export const boardNowKey = (is: BoardNow['is']): MessageKey => (is === 'waiting' ? 'board.card.waiting' : `board.status.${is}`)
