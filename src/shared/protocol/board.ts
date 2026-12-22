// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export type BoardActor = { kind: 'user' } | { kind: 'session'; sessionId: string; name: string }

export type BoardItemStatus = 'todo' | 'in_progress' | 'blocked' | 'in_review'

export type BoardOutput =
  | { kind: 'file'; path: string }
  | { kind: 'commit'; sha: string; subject?: string | undefined }
  | { kind: 'branch'; name: string }
  | { kind: 'build'; name: string; version?: string | undefined; path?: string | undefined }
  | { kind: 'tests'; passed: number; failed: number; source?: string | undefined }
  | { kind: 'text'; text: string }

export interface BoardStage {
  id: string
  name: string
  review: boolean
  reviewer: BoardActor
}

export interface BoardType {
  id: string
  name: string
  stageIds: string[]
}

export interface BoardSentBack {
  by: BoardActor
  comment: string
  at: number
}

export interface BoardStageRecord {
  outputs: BoardOutput[]
  skipped?: { reason: string; by: BoardActor } | undefined
  review?: boolean | undefined
  finishedBy?: BoardActor | undefined
  finishedAt?: number | undefined
  approvedBy?: BoardActor | undefined
  sentBack: BoardSentBack[]
}

export interface BoardClosed {
  kind: 'done' | 'cancelled'
  at: number
  reason?: string | undefined
}

export interface BoardLink {
  kind: 'session' | 'branch' | 'commit'
  ref: string
}

export interface BoardItem {
  id: string
  number: number
  title: string
  description: string
  typeId: string
  stageId: string
  status: BoardItemStatus
  blockedReason?: string | undefined
  closed?: BoardClosed | undefined
  holder?: BoardActor | undefined
  createdBy: BoardActor
  createdAt: number
  updatedAt: number
  stages: Record<string, BoardStageRecord>
  links: BoardLink[]
}

export interface Board {
  version: 1
  on: boolean
  nextNumber: number
  stages: BoardStage[]
  types: BoardType[]
  items: BoardItem[]
}

export interface BoardHistoryLine {
  at: number
  itemId: string
  actor: BoardActor
  action: string
  detail?: string | undefined
}

export interface BoardStageDraft {
  id?: string | undefined
  name: string
  review: boolean
  reviewer: BoardActor
}

export interface BoardTypeDraft {
  id?: string | undefined
  name: string
  stageIds: string[]
}

export type BoardCommand =
  | { op: 'create'; title: string; typeId?: string | undefined; description?: string | undefined }
  | { op: 'edit'; itemNumber: number; title?: string | undefined; description?: string | undefined }
  | { op: 'reorder'; itemNumber: number; beforeNumber?: number | undefined }
  | { op: 'move'; itemNumber: number; toStageId: string; outputs?: BoardOutput[] | undefined }
  | { op: 'take'; itemNumber: number }
  | { op: 'give_up'; itemNumber: number }
  | { op: 'assign'; itemNumber: number; holder: BoardActor | null }
  | { op: 'set_status'; itemNumber: number; status: 'todo' | 'in_progress' | 'blocked'; reason?: string | undefined }
  | { op: 'note'; itemNumber: number; outputs: BoardOutput[] }
  | { op: 'finish'; itemNumber: number; outputs: BoardOutput[] }
  | { op: 'skip'; itemNumber: number; stageId: string; reason: string }
  | { op: 'set_review'; itemNumber: number; stageId: string; review: boolean }
  | { op: 'approve'; itemNumber: number; comment?: string | undefined }
  | { op: 'send_back'; itemNumber: number; comment: string }
  | { op: 'cancel'; itemNumber: number; reason: string }
  | { op: 'reopen'; itemNumber: number }
  | { op: 'delete'; itemNumber: number }
  | { op: 'switch'; on: boolean }
  | { op: 'save_stages'; stages: BoardStageDraft[]; moveItemsTo?: Record<string, string> | undefined }
  | { op: 'save_types'; types: BoardTypeDraft[]; moveItemsTo?: Record<string, string> | undefined }

export type BoardRefusalReason =
  | 'board_off'
  | 'user_only'
  | 'no_such_item'
  | 'no_such_stage'
  | 'no_such_type'
  | 'closed'
  | 'not_closed'
  | 'needs_title'
  | 'too_long'
  | 'too_many_outputs'
  | 'needs_output'
  | 'needs_reason'
  | 'needs_comment'
  | 'held_by_other'
  | 'not_holder'
  | 'waiting_for_review'
  | 'needs_review'
  | 'not_in_review'
  | 'own_review'
  | 'not_reviewer'
  | 'one_stage_at_a_time'
  | 'stage_not_used'
  | 'stage_passed'
  | 'already_there'
  | 'other_stage'
  | 'needs_target'
  | 'no_stages'

export interface BoardRefusal {
  reason: BoardRefusalReason
  message: string
}

export type BoardApplyResult = { ok: true; itemNumber?: number | undefined } | { ok: false; refusal: BoardRefusal }

export type BoardConfig = Pick<Board, 'on' | 'stages' | 'types'>

export type BoardChange =
  | { kind: 'item'; item: BoardItem; index: number }
  | { kind: 'removed'; itemId: string }
  | { kind: 'config'; config: BoardConfig; items: BoardItem[] }

export interface BoardApi {
  boardGet(projectId: string): Promise<Board>
  boardHistory(projectId: string, itemId: string, limit?: number): Promise<BoardHistoryLine[]>
  boardApply(projectId: string, command: BoardCommand): Promise<BoardApplyResult>
  openBoardInWindow(projectId: string, itemNumber: number): Promise<boolean>
}

export type BoardEvent =
  | { type: 'board.changed'; projectId: string; change: BoardChange }
  | { type: 'board.open'; projectId: string; itemNumber?: number | undefined }

export type BoardWindowPush =
  | { tool: 'board'; kind: 'changed'; change: BoardChange }
  | { tool: 'board'; kind: 'open'; itemNumber: number }
