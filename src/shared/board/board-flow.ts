// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardCommand, BoardItem, BoardOutput } from '@shared/protocol'
import { boardOutputsOverLimit } from './board-limits'
import { boardReasonRefusal } from './board-items'
import {
  boardReviewOn,
  boardStageIndex,
  boardStageIsUsable,
  boardStageName,
  boardStageRecord,
  boardStagesForItem,
  nextBoardStage
} from './board-read'
import { approveBoardItemByMove } from './board-review'
import {
  addOutputsToStage,
  advanceBoardItem,
  historyLine,
  isBoardRefused,
  itemApplied,
  patchStageRecord,
  refuseBoard,
  thenApply,
  withOpenItem,
  type BoardRuling,
  type BoardStep
} from './board-step'

type Command<K extends BoardCommand['op']> = Extract<BoardCommand, { op: K }>

export function finishBoardStage(step: BoardStep, command: Command<'finish'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => finishStage(step, item, command.outputs))
}

export function moveBoardItem(step: BoardStep, command: Command<'move'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => {
    const refusal = unusedStageRefusal(step, item, command.toStageId)
    if (refusal) return refusal
    const to = boardStageIndex(step.board, command.toStageId)
    const from = boardStageIndex(step.board, item.stageId)
    if (to === from) return refuseBoard('already_there')
    return to < from ? moveBack(step, item, command.toStageId) : moveForward(step, item, command)
  })
}

export function skipBoardStage(step: BoardStep, command: Command<'skip'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => {
    const refusal = unusedStageRefusal(step, item, command.stageId) ?? reasonRefused(command.reason)
    if (refusal) return refusal
    const to = boardStageIndex(step.board, command.stageId)
    const from = boardStageIndex(step.board, item.stageId)
    if (to < from) return refuseBoard('stage_passed')
    if (to === from && item.status === 'in_review') return refuseBoard('waiting_for_review')
    if (step.actor.kind === 'session' && boardReviewOn(step.board, item, command.stageId)) return refuseBoard('needs_review')
    const reason = command.reason.trim()
    const skipped = patchStageRecord(item, command.stageId, { skipped: { reason, by: step.actor } })
    const next = to === from ? advanceBoardItem(step.board, skipped, step.context.at) : skipped
    return itemApplied(step, next, [historyLine(step, item, `Skipped ${boardStageName(step.board, command.stageId)}`, reason)])
  })
}

export function setBoardStageReview(step: BoardStep, command: Command<'set_review'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => {
    const refusal = unusedStageRefusal(step, item, command.stageId)
    if (refusal) return refusal
    const action = `Review before next stage ${command.review ? 'on' : 'off'} for ${boardStageName(step.board, command.stageId)}`
    return itemApplied(step, patchStageRecord(item, command.stageId, { review: command.review }), [historyLine(step, item, action)])
  })
}

function finishStage(step: BoardStep, item: BoardItem, outputs: readonly BoardOutput[]): BoardRuling {
  if (item.status === 'in_review') return refuseBoard('waiting_for_review')
  const record = boardStageRecord(item, item.stageId)
  if (record.outputs.length + outputs.length === 0) return refuseBoard('needs_output')
  const over = boardOutputsOverLimit(record.outputs.length, outputs)
  if (over) return { refused: over }
  const { actor, context, board } = step
  const finishedPatch = { finishedBy: actor, finishedAt: context.at, approvedBy: undefined }
  const finished = patchStageRecord(addOutputsToStage(item, outputs), item.stageId, finishedPatch)
  const next = boardReviewOn(board, item, item.stageId)
    ? { ...finished, status: 'in_review' as const, blockedReason: undefined }
    : advanceBoardItem(board, finished, context.at)
  return itemApplied(step, next, [historyLine(step, item, `Finished ${boardStageName(board, item.stageId)}`)])
}

function moveBack(step: BoardStep, item: BoardItem, stageId: string): BoardRuling {
  const cleared = { skipped: undefined, finishedBy: undefined, finishedAt: undefined, approvedBy: undefined }
  const reopened = { ...patchStageRecord(item, stageId, cleared), stageId, status: 'in_progress' as const, blockedReason: undefined }
  return itemApplied(step, reopened, [historyLine(step, item, `Moved back to ${boardStageName(step.board, stageId)}`)])
}

function moveForward(step: BoardStep, item: BoardItem, command: Command<'move'>): BoardRuling {
  if (nextBoardStage(step.board, item)?.id !== command.toStageId)
    return refuseBoard(boardStageIsUsable(step.board, item, command.toStageId) ? 'one_stage_at_a_time' : 'stage_not_used')
  if (item.status === 'in_review')
    return step.actor.kind === 'user' ? approveBoardItemByMove(step, item) : refuseBoard('waiting_for_review')
  const finished = finishStage(step, item, command.outputs ?? [])
  if (isBoardRefused(finished) || step.actor.kind !== 'user') return finished
  const inReview = finished.board.items.find((i) => i.id === item.id && i.status === 'in_review')
  return inReview ? thenApply(finished, (board) => approveBoardItemByMove({ ...step, board }, inReview)) : finished
}

function unusedStageRefusal(step: BoardStep, item: BoardItem, stageId: string): BoardRuling | undefined {
  if (boardStageIndex(step.board, stageId) < 0) return refuseBoard('no_such_stage')
  return boardStagesForItem(step.board, item).some((s) => s.id === stageId) ? undefined : refuseBoard('stage_not_used')
}

function reasonRefused(reason: string): BoardRuling | undefined {
  const refusal = boardReasonRefusal(reason, 'The reason')
  return refusal ? { refused: refusal } : undefined
}
