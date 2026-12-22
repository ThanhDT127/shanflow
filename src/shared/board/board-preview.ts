// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardActor, BoardRefusalReason } from '@shared/protocol'
import { applyBoardCommand } from './board-rules'

export type BoardMovePreview = 'ok' | 'needs_outputs' | 'approves' | { refused: BoardRefusalReason }

const PREVIEW_CONTEXT = { at: 0, newId: '' }

export function previewBoardMove(board: Board, actor: BoardActor, itemNumber: number, toStageId: string): BoardMovePreview {
  const ruling = applyBoardCommand(board, actor, { op: 'move', itemNumber, toStageId }, PREVIEW_CONTEXT)
  if ('refused' in ruling) return ruling.refused.reason === 'needs_output' ? 'needs_outputs' : { refused: ruling.refused.reason }
  return ruling.reviewEnded ? 'approves' : 'ok'
}
