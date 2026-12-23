// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardActor, BoardItem, BoardItemStatus, BoardItemText, BoardStage, BoardStageRecord, BoardTopic, BoardType } from '@shared/protocol'

const EMPTY_STAGE_RECORD: BoardStageRecord = { outputs: [], sentBack: [] }

export type BoardShownStatus = BoardItemStatus | 'on_hold'

export const boardShownStatus = (item: BoardItem): BoardShownStatus => (item.hold && !item.closed ? 'on_hold' : item.status)

export type BoardEditKind = 'title' | 'description' | 'both' | 'added'

export function boardEditKind({ title, description }: Partial<BoardItemText>): BoardEditKind {
  if (title !== undefined) return description === undefined ? 'title' : 'both'
  return description === '' ? 'added' : 'description'
}

export const sameName = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase()

export const boardItemByNumber = (board: Board, itemNumber: number): BoardItem | undefined =>
  board.items.find((item) => item.number === itemNumber)

export const boardStageById = (board: Board, stageId: string): BoardStage | undefined =>
  board.stages.find((stage) => stage.id === stageId)

export const boardStageIndex = (board: Board, stageId: string): number => board.stages.findIndex((s) => s.id === stageId)

export const boardStageName = (board: Board, stageId: string): string => boardStageById(board, stageId)?.name ?? stageId

export const boardTypeOf = (board: Board, item: BoardItem): BoardType | undefined =>
  board.types.find((type) => type.id === item.typeId)

export const boardTopicById = (board: Board, topicId: string | null | undefined): BoardTopic | undefined =>
  board.topics.find((topic) => topic.id === topicId)

export const boardTopicNamed = (board: Board, name: string): BoardTopic | undefined =>
  board.topics.find((topic) => sameName(topic.name, name))

export const boardTopicOf = (board: Board, item: BoardItem): BoardTopic | undefined => boardTopicById(board, item.topicId)

export interface BoardTopicCount {
  readonly done: number
  readonly total: number
  readonly onHold: number
}

const NO_ITEMS: BoardTopicCount = { done: 0, total: 0, onHold: 0 }
const countsOf = new WeakMap<Board, Map<string, BoardTopicCount>>()

function countTopics(board: Board): Map<string, BoardTopicCount> {
  const counts = new Map<string, BoardTopicCount>()
  for (const { topicId, closed, hold } of board.items) {
    if (!topicId || closed?.kind === 'cancelled') continue
    const { done, total, onHold } = counts.get(topicId) ?? NO_ITEMS
    counts.set(topicId, { done: done + (closed ? 1 : 0), total: total + 1, onHold: onHold + (hold && !closed ? 1 : 0) })
  }
  countsOf.set(board, counts)
  return counts
}

export const boardTopicCount = (board: Board, topicId: string): BoardTopicCount =>
  (countsOf.get(board) ?? countTopics(board)).get(topicId) ?? NO_ITEMS

export const boardTopicIsOpen = ({ done, total }: BoardTopicCount): boolean => total === 0 || done < total

export const boardStageRecord = (item: BoardItem, stageId: string): BoardStageRecord =>
  item.stages[stageId] ?? EMPTY_STAGE_RECORD

export const sameBoardActor = (a: BoardActor, b: BoardActor): boolean =>
  a.kind === 'user' ? b.kind === 'user' : b.kind === 'session' && a.sessionId === b.sessionId

export const boardActorName = (actor: BoardActor): string => (actor.kind === 'user' ? 'the user' : actor.name)

export function boardStagesForItem(board: Board, item: BoardItem): BoardStage[] {
  const used = boardTypeOf(board, item)?.stageIds
  return used ? board.stages.filter(({ id }) => id === item.stageId || used.includes(id)) : board.stages
}

export function boardStageHasWork(item: BoardItem, stageId: string): boolean {
  const { finishedBy, outputs, sentBack, replies = [] } = boardStageRecord(item, stageId)
  return !!finishedBy || outputs.length + sentBack.length + replies.length > 0
}

export function boardStagesShown(board: Board, item: BoardItem): BoardStage[] {
  const used = boardStagesForItem(board, item)
  return board.stages.filter((stage) => used.includes(stage) || !!item.stages[stage.id]?.skipped || boardStageHasWork(item, stage.id))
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
  return !item.closed && boardShownStatus(item) === 'in_review' && boardItemReviewer(board, item).kind === 'user'
}

export const boardItemsWaitingForUser = (board: Board): BoardItem[] =>
  board.items.filter((item) => boardItemWaitsForUser(board, item))
