// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardActor, BoardCommand, BoardStageDraft, BoardTypeDraft } from '@shared/protocol'
import { BOARD_USER } from '@shared/board/board-defaults'

export type BoardSetupProblem = 'blank_name' | 'last_one' | 'no_stage_lit'

export interface BoardSetupTarget {
  id: string
  name: string
}

export type BoardSetupPlan =
  | { kind: 'save'; command: BoardCommand }
  | { kind: 'unchanged' }
  | { kind: 'problem'; problem: BoardSetupProblem }
  | { kind: 'needs_target'; count: number; targets: BoardSetupTarget[] }

export type BoardStageEdit =
  | { kind: 'rename'; index: number; name: string }
  | { kind: 'review'; index: number; review: boolean }
  | { kind: 'reviewer'; index: number; reviewer: BoardActor }
  | { kind: 'move'; from: number; to: number }
  | { kind: 'add'; name: string }
  | { kind: 'remove'; index: number; moveItemsTo?: string | undefined }

export type BoardTypeEdit =
  | { kind: 'rename'; index: number; name: string }
  | { kind: 'toggle_stage'; index: number; stageId: string }
  | { kind: 'add'; name: string }
  | { kind: 'remove'; index: number; moveItemsTo?: string | undefined }

interface Named {
  id?: string | undefined
  name: string
}

const problem = (p: BoardSetupProblem): BoardSetupPlan => ({ kind: 'problem', problem: p })

const patched = <T>(drafts: readonly T[], index: number, patch: Partial<T>): T[] =>
  drafts.map((d, i) => (i === index ? { ...d, ...patch } : d))

function moved<T>(drafts: readonly T[], from: number, to: number): T[] {
  const next = [...drafts]
  const [taken] = next.splice(from, 1)
  if (taken !== undefined) next.splice(to, 0, taken)
  return next
}

function renamed<T extends Named>(drafts: readonly T[], index: number, name: string): T[] | BoardSetupPlan {
  const trimmed = name.trim()
  if (!trimmed) return problem('blank_name')
  if (trimmed === drafts[index]?.name) return { kind: 'unchanged' }
  return patched(drafts, index, { name: trimmed } as Partial<T>)
}

interface Removal<T> {
  drafts: T[]
  moveItemsTo?: Record<string, string>
}

function removal<T extends Named>(
  drafts: readonly T[],
  index: number,
  used: number,
  moveItemsTo: string | undefined
): Removal<T> | BoardSetupPlan {
  const gone = drafts[index]?.id ?? ''
  if (drafts.length <= 1) return problem('last_one')
  const rest = drafts.filter((_, i) => i !== index)
  if (used === 0) return { drafts: rest }
  if (moveItemsTo === undefined) {
    return { kind: 'needs_target', count: used, targets: rest.map((d) => ({ id: d.id ?? '', name: d.name })) }
  }
  return { drafts: rest, moveItemsTo: { [gone]: moveItemsTo } }
}

const stageDrafts = (board: Board): BoardStageDraft[] =>
  board.stages.map(({ id, name, review, reviewer }) => ({ id, name, review, reviewer }))

const typeDrafts = (board: Board): BoardTypeDraft[] =>
  board.types.map(({ id, name, stageIds }) => ({ id, name, stageIds: [...stageIds] }))

const saveStages = (stages: BoardStageDraft[], moveItemsTo?: Record<string, string>): BoardSetupPlan => ({
  kind: 'save',
  command: moveItemsTo ? { op: 'save_stages', stages, moveItemsTo } : { op: 'save_stages', stages }
})

const saveTypes = (types: BoardTypeDraft[], moveItemsTo?: Record<string, string>): BoardSetupPlan => ({
  kind: 'save',
  command: moveItemsTo ? { op: 'save_types', types, moveItemsTo } : { op: 'save_types', types }
})

export function planBoardStageEdit(board: Board, edit: BoardStageEdit): BoardSetupPlan {
  const drafts = stageDrafts(board)
  switch (edit.kind) {
    case 'rename': {
      const next = renamed(drafts, edit.index, edit.name)
      return Array.isArray(next) ? saveStages(next) : next
    }
    case 'review':
      return saveStages(patched(drafts, edit.index, { review: edit.review }))
    case 'reviewer':
      return saveStages(patched(drafts, edit.index, { reviewer: edit.reviewer }))
    case 'move':
      return saveStages(moved(drafts, edit.from, edit.to))
    case 'add': {
      const name = edit.name.trim()
      return name ? saveStages([...drafts, { name, review: false, reviewer: BOARD_USER }]) : problem('blank_name')
    }
    case 'remove': {
      const id = drafts[edit.index]?.id
      const used = board.items.filter((item) => item.stageId === id).length
      const next = removal(drafts, edit.index, used, edit.moveItemsTo)
      return 'kind' in next ? next : saveStages(next.drafts, next.moveItemsTo)
    }
  }
}

export function planBoardTypeEdit(board: Board, edit: BoardTypeEdit): BoardSetupPlan {
  const drafts = typeDrafts(board)
  switch (edit.kind) {
    case 'rename': {
      const next = renamed(drafts, edit.index, edit.name)
      return Array.isArray(next) ? saveTypes(next) : next
    }
    case 'toggle_stage': {
      const lit = new Set(drafts[edit.index]?.stageIds)
      if (lit.has(edit.stageId)) lit.delete(edit.stageId)
      else lit.add(edit.stageId)
      if (lit.size === 0) return problem('no_stage_lit')
      const stageIds = board.stages.map((s) => s.id).filter((id) => lit.has(id))
      return saveTypes(patched(drafts, edit.index, { stageIds }))
    }
    case 'add': {
      const name = edit.name.trim()
      return name ? saveTypes([...drafts, { name, stageIds: board.stages.map((s) => s.id) }]) : problem('blank_name')
    }
    case 'remove': {
      const id = drafts[edit.index]?.id
      const used = board.items.filter((item) => item.typeId === id).length
      const next = removal(drafts, edit.index, used, edit.moveItemsTo)
      return 'kind' in next ? next : saveTypes(next.drafts, next.moveItemsTo)
    }
  }
}
