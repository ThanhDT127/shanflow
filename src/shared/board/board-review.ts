// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardCommand, BoardItem } from '@shared/protocol'
import { BOARD_USER } from './board-defaults'
import { BOARD_LIMITS, boardTextOverLimit } from './board-limits'
import { boardStageById, boardStageName, boardStageRecord, sameBoardActor } from './board-read'
import {
  BOARD_UNBLOCKED,
  advanceBoardItem,
  historyLine,
  itemApplied,
  patchStageRecord,
  refuseBoard,
  withOpenItem,
  type BoardReviewEnded,
  type BoardRuling,
  type BoardStep
} from './board-step'

type Command<K extends BoardCommand['op']> = Extract<BoardCommand, { op: K }>

export function approveBoardItem(step: BoardStep, command: Command<'approve'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => {
    const comment = command.comment?.trim() || undefined
    const over = boardTextOverLimit('The comment', comment, BOARD_LIMITS.textChars)
    if (over) return { refused: over }
    return reviewRefusal(step, item) ?? approveInReview(step, item, `Approved ${boardStageName(step.board, item.stageId)}`, comment)
  })
}

export function approveBoardItemByMove(step: BoardStep, item: BoardItem): BoardRuling {
  return approveInReview(step, item, `Approved ${boardStageName(step.board, item.stageId)} (moved)`)
}

export function sendBackBoardItem(step: BoardStep, command: Command<'send_back'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => {
    const refusal = reviewRefusal(step, item)
    if (refusal) return refusal
    const comment = command.comment.trim()
    if (!comment) return refuseBoard('needs_comment')
    const over = boardTextOverLimit('The comment', comment, BOARD_LIMITS.textChars)
    if (over) return { refused: over }
    const record = boardStageRecord(item, item.stageId)
    const sentBack = [...record.sentBack, { by: step.actor, comment, at: step.context.at }]
    const reopened = { ...patchStageRecord(item, item.stageId, { sentBack }), status: 'in_progress' as const }
    const line = historyLine(step, item, `Sent back ${boardStageName(step.board, item.stageId)}`, comment)
    const applied = itemApplied(step, reopened, [line])
    return { ...applied, reviewEnded: { ...reviewFacts(step, item), verdict: 'sent_back', comment } }
  })
}

export function replyOnBoardItem(step: BoardStep, command: Command<'reply'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => {
    if (item.status !== 'blocked') return refuseBoard('not_blocked')
    if (item.blockedBy?.kind !== 'session') return refuseBoard('nobody_to_reply')
    if (!sameBoardActor(item.blockedBy, command.to) || item.blockedReason !== command.reason) return refuseBoard('block_changed')
    const text = command.text.trim()
    if (!text) return refuseBoard('needs_reply')
    const over = boardTextOverLimit('The reply', text, BOARD_LIMITS.textChars)
    if (over) return { refused: over }
    const earlier = boardStageRecord(item, item.stageId).replies ?? []
    const replies = [...earlier, { by: step.actor, text, at: step.context.at }]
    const resumed = { ...patchStageRecord(item, item.stageId, { replies }), ...BOARD_UNBLOCKED, status: 'in_progress' as const }
    const applied = itemApplied(step, resumed, [historyLine(step, item, 'Replied', text)])
    return { ...applied, reviewEnded: { ...reviewFacts(step, item), tell: item.blockedBy, verdict: 'replied', comment: text } }
  })
}

function reviewRefusal(step: BoardStep, item: BoardItem): BoardRuling | undefined {
  if (item.status !== 'in_review') return refuseBoard('not_in_review')
  const { actor } = step
  if (actor.kind === 'user') return undefined
  const finishedBy = boardStageRecord(item, item.stageId).finishedBy
  if (finishedBy && sameBoardActor(finishedBy, actor)) return refuseBoard('own_review')
  const reviewer = boardStageById(step.board, item.stageId)?.reviewer
  return reviewer && sameBoardActor(reviewer, actor) ? undefined : refuseBoard('not_reviewer')
}

function approveInReview(step: BoardStep, item: BoardItem, action: string, comment?: string): BoardRuling {
  const approved = patchStageRecord(item, item.stageId, { approvedBy: step.actor })
  const advanced = advanceBoardItem(step.board, approved, step.context.at)
  const nextStageName = advanced.closed ? undefined : boardStageName(step.board, advanced.stageId)
  const applied = itemApplied(step, advanced, [historyLine(step, item, action, comment)])
  return { ...applied, reviewEnded: { ...reviewFacts(step, item), verdict: 'approved', comment, nextStageName } }
}

function reviewFacts(step: BoardStep, item: BoardItem): Omit<BoardReviewEnded, 'verdict'> {
  return {
    itemNumber: item.number,
    itemTitle: item.title,
    stageId: item.stageId,
    stageName: boardStageName(step.board, item.stageId),
    by: step.actor,
    tell: boardStageRecord(item, item.stageId).finishedBy ?? BOARD_USER
  }
}
