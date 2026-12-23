// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardCommand, BoardHistoryLine, BoardItem } from '@shared/protocol'
import { BOARD_UNBLOCKED, historyLine, refuseBoard, type BoardApplied, type BoardRuling, type BoardStep } from './board-step'

type Command<K extends BoardCommand['op']> = Extract<BoardCommand, { op: K }>
type Relocation = Map<string, string>

export function switchBoard(step: BoardStep, command: Command<'switch'>): BoardRuling {
  return configApplied({ ...step.board, on: command.on }, [], [])
}

export function saveBoardStages(step: BoardStep, command: Command<'save_stages'>): BoardRuling {
  if (command.stages.length === 0) return refuseBoard('no_stages')
  const ids = mintBoardIds(command.stages, step.board.stages.map((s) => s.id))
  const stages = command.stages.map((s, i) => ({ id: ids[i] ?? '', name: s.name.trim(), review: s.review, reviewer: s.reviewer }))
  const kept = new Set(ids)
  const relocation = relocateItems(step.board.items, (item) => item.stageId, kept, command.moveItemsTo)
  if (!relocation) return refuseBoard('needs_target')
  const types = step.board.types.map((t) => ({ ...t, stageIds: t.stageIds.filter((id) => kept.has(id)) }))
  const board = { ...step.board, stages, types }
  const moveToStage = (item: BoardItem, stageId: string): BoardItem => ({
    ...item,
    stageId,
    status: 'todo',
    ...BOARD_UNBLOCKED,
    statusAt: step.context.at,
    updatedAt: step.context.at
  })
  const name = (stageId: string): string => stages.find((s) => s.id === stageId)?.name ?? stageId
  return relocatedApplied({ ...step, board }, relocation, moveToStage, (id) => `Moved to ${name(id)} (stage removed)`)
}

export function saveBoardTypes(step: BoardStep, command: Command<'save_types'>): BoardRuling {
  const ids = mintBoardIds(command.types, step.board.types.map((t) => t.id))
  const stageIds = new Set(step.board.stages.map((s) => s.id))
  const types = command.types.map((t, i) => ({
    id: ids[i] ?? '',
    name: t.name.trim(),
    stageIds: t.stageIds.filter((id) => stageIds.has(id))
  }))
  const relocation = relocateItems(step.board.items, (item) => item.typeId, new Set(ids), command.moveItemsTo)
  if (!relocation) return refuseBoard('needs_target')
  const retype = (item: BoardItem, typeId: string): BoardItem => ({ ...item, typeId, updatedAt: step.context.at })
  const name = (typeId: string): string => types.find((t) => t.id === typeId)?.name ?? typeId
  return relocatedApplied({ ...step, board: { ...step.board, types } }, relocation, retype, (id) => `Type changed to ${name(id)} (type removed)`)
}

function relocatedApplied(
  step: BoardStep,
  relocation: Relocation,
  relocate: (item: BoardItem, target: string) => BoardItem,
  action: (target: string) => string
): BoardApplied {
  const moved: BoardItem[] = []
  const lines: BoardHistoryLine[] = []
  const items = step.board.items.map((item) => {
    const target = relocation.get(item.id)
    if (target === undefined) return item
    const next = relocate(item, target)
    moved.push(next)
    lines.push(historyLine(step, item, action(target)))
    return next
  })
  return configApplied({ ...step.board, items }, moved, lines)
}

function configApplied(board: Board, items: BoardItem[], lines: BoardHistoryLine[]): BoardApplied {
  return { board, lines, change: { kind: 'config', config: { on: board.on, stages: board.stages, types: board.types }, items } }
}

function relocateItems(
  items: readonly BoardItem[],
  keyOf: (item: BoardItem) => string,
  kept: ReadonlySet<string>,
  moveItemsTo: Record<string, string> | undefined
): Relocation | undefined {
  const relocation: Relocation = new Map()
  for (const item of items) {
    if (kept.has(keyOf(item))) continue
    const target = moveItemsTo?.[keyOf(item)]
    if (target === undefined || !kept.has(target)) return undefined
    relocation.set(item.id, target)
  }
  return relocation
}

function mintBoardIds(drafts: readonly { id?: string | undefined; name: string }[], existing: readonly string[]): string[] {
  const taken = new Set([...existing, ...drafts.flatMap((d) => (d.id ? [d.id] : []))])
  return drafts.map((draft) => {
    if (draft.id) return draft.id
    const slug = draft.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'new'
    let id = slug
    for (let n = 2; taken.has(id); n++) id = `${slug}-${n}`
    taken.add(id)
    return id
  })
}
