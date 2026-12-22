// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardActor, BoardItem, BoardStage, BoardStageRecord, BoardType } from '@shared/protocol'

const EMPTY_STAGE_RECORD: BoardStageRecord = { outputs: [], sentBack: [] }

export const boardItemByNumber = (board: Board, itemNumber: number): BoardItem | undefined =>
  board.items.find((item) => item.number === itemNumber)

export const boardStageById = (board: Board, stageId: string): BoardStage | undefined =>
  board.stages.find((stage) => stage.id === stageId)

export const boardStageIndex = (board: Board, stageId: string): number => board.stages.findIndex((s) => s.id === stageId)

export const boardStageName = (board: Board, stageId: string): string => boardStageById(board, stageId)?.name ?? stageId

export const boardTypeOf = (board: Board, item: BoardItem): BoardType | undefined =>
  board.types.find((type) => type.id === item.typeId)

export const boardStageRecord = (item: BoardItem, stageId: string): BoardStageRecord =>
  item.stages[stageId] ?? EMPTY_STAGE_RECORD

export const sameBoardActor = (a: BoardActor, b: BoardActor): boolean =>
  a.kind === 'user' ? b.kind === 'user' : b.kind === 'session' && a.sessionId === b.sessionId

export const boardActorName = (actor: BoardActor): string => (actor.kind === 'user' ? 'the user' : actor.name)

export function boardStagesForItem(board: Board, item: BoardItem): BoardStage[] {
  const used = boardTypeOf(board, item)?.stageIds
  return used ? board.stages.filter((stage) => used.includes(stage.id)) : board.stages
}

export function boardStageIsUsable(board: Board, item: BoardItem, stageId: string): boolean {
  return boardStagesForItem(board, item).some((s) => s.id === stageId) && !boardStageRecord(item, stageId).skipped
}

export function nextBoardStage(board: Board, item: BoardItem): BoardStage | undefined {
  const current = boardStageIndex(board, item.stageId)
  return board.stages.find((stage, index) => index > current && boardStageIsUsable(board, item, stage.id))
}

export function boardReviewOn(board: Board, item: BoardItem, stageId: string): boolean {
  return boardStageRecord(item, stageId).review ?? boardStageById(board, stageId)?.review ?? false
}

export const boardOpenItems = (board: Board): BoardItem[] => board.items.filter((item) => !item.closed)

export function boardClosedItems(board: Board): BoardItem[] {
  return board.items.filter((item) => item.closed).sort((a, b) => (b.closed?.at ?? 0) - (a.closed?.at ?? 0))
}

export function boardItemsByStage(board: Board): Record<string, BoardItem[]> {
  const byStage: Record<string, BoardItem[]> = Object.fromEntries(board.stages.map((s) => [s.id, []]))
  for (const item of boardOpenItems(board)) byStage[item.stageId]?.push(item)
  return byStage
}

export function boardItemReviewer(board: Board, item: BoardItem): BoardActor {
  const reviewer = boardStageById(board, item.stageId)?.reviewer ?? { kind: 'user' }
  const finishedBy = boardStageRecord(item, item.stageId).finishedBy
  return finishedBy && sameBoardActor(reviewer, finishedBy) ? { kind: 'user' } : reviewer
}

export function boardItemWaitsForUser(board: Board, item: BoardItem): boolean {
  return !item.closed && item.status === 'in_review' && boardItemReviewer(board, item).kind === 'user'
}

export const boardItemsWaitingForUser = (board: Board): BoardItem[] =>
  board.items.filter((item) => boardItemWaitsForUser(board, item))
