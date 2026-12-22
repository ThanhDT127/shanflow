// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type {
  Board,
  BoardActor,
  BoardChange,
  BoardHistoryLine,
  BoardItem,
  BoardOutput,
  BoardRefusal,
  BoardRefusalReason,
  BoardStageRecord
} from '@shared/protocol'
import { boardRefusal } from './board-refusals'
import { boardItemByNumber, boardStageRecord, nextBoardStage } from './board-read'

export interface BoardApplyContext {
  readonly at: number
  readonly newId: string
}

export interface BoardReviewEnded {
  itemNumber: number
  itemTitle: string
  stageId: string
  stageName: string
  verdict: 'approved' | 'sent_back'
  by: BoardActor
  finishedBy: BoardActor
  comment?: string | undefined
  nextStageName?: string | undefined
}

export interface BoardApplied {
  board: Board
  lines: BoardHistoryLine[]
  change: BoardChange
  itemNumber?: number | undefined
  reviewEnded?: BoardReviewEnded | undefined
}

export type BoardRuling = BoardApplied | { refused: BoardRefusal }

export interface BoardStep {
  readonly board: Board
  readonly actor: BoardActor
  readonly context: BoardApplyContext
}

export const refuseBoard = (reason: BoardRefusalReason, detail?: string): BoardRuling => ({
  refused: boardRefusal(reason, detail)
})

export const isBoardRefused = (ruling: BoardRuling): ruling is { refused: BoardRefusal } => 'refused' in ruling

export function historyLine(step: BoardStep, item: BoardItem, action: string, detail?: string): BoardHistoryLine {
  const line: BoardHistoryLine = { at: step.context.at, itemId: item.id, actor: step.actor, action }
  return detail ? { ...line, detail } : line
}

export function withOpenItem(step: BoardStep, itemNumber: number, act: (item: BoardItem) => BoardRuling): BoardRuling {
  const item = boardItemByNumber(step.board, itemNumber)
  if (!item) return refuseBoard('no_such_item', `#${itemNumber}`)
  return item.closed ? refuseBoard('closed') : act(item)
}

export function withAnyItem(step: BoardStep, itemNumber: number, act: (item: BoardItem) => BoardRuling): BoardRuling {
  const item = boardItemByNumber(step.board, itemNumber)
  return item ? act(item) : refuseBoard('no_such_item', `#${itemNumber}`)
}

export function itemApplied(step: BoardStep, item: BoardItem, lines: BoardHistoryLine[]): BoardApplied {
  const touched = linkBoardActor({ ...item, updatedAt: step.context.at }, step.actor)
  const index = step.board.items.findIndex((i) => i.id === item.id)
  const items = step.board.items.map((i) => (i.id === item.id ? touched : i))
  return {
    board: { ...step.board, items },
    lines,
    change: { kind: 'item', item: touched, index },
    itemNumber: item.number
  }
}

export function thenApply(first: BoardApplied, next: (board: Board) => BoardRuling): BoardRuling {
  const second = next(first.board)
  return isBoardRefused(second) ? second : { ...second, lines: [...first.lines, ...second.lines] }
}

export function patchStageRecord(item: BoardItem, stageId: string, patch: Partial<BoardStageRecord>): BoardItem {
  return { ...item, stages: { ...item.stages, [stageId]: { ...boardStageRecord(item, stageId), ...patch } } }
}

export function addOutputsToStage(item: BoardItem, outputs: readonly BoardOutput[]): BoardItem {
  const record = boardStageRecord(item, item.stageId)
  const noted = patchStageRecord(item, item.stageId, { outputs: [...record.outputs, ...outputs] })
  return outputs.reduce(linkOutput, noted)
}

export function advanceBoardItem(board: Board, item: BoardItem, at: number): BoardItem {
  const next = nextBoardStage(board, item)
  const moved = { ...item, blockedReason: undefined, holder: undefined }
  return next ? { ...moved, stageId: next.id, status: 'todo' } : { ...moved, closed: { kind: 'done', at } }
}

function linkBoardActor(item: BoardItem, actor: BoardActor): BoardItem {
  return actor.kind === 'session' ? addLink(item, 'session', actor.sessionId) : item
}

function linkOutput(item: BoardItem, output: BoardOutput): BoardItem {
  if (output.kind === 'commit') return addLink(item, 'commit', output.sha)
  return output.kind === 'branch' ? addLink(item, 'branch', output.name) : item
}

function addLink(item: BoardItem, kind: BoardItem['links'][number]['kind'], ref: string): BoardItem {
  return item.links.some((l) => l.kind === kind && l.ref === ref) ? item : { ...item, links: [...item.links, { kind, ref }] }
}
