// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardCommand, BoardItem, BoardRefusal } from '@shared/protocol'
import { BOARD_LIMITS, boardOutputsOverLimit, boardTextOverLimit } from './board-limits'
import { boardActorName, boardStageName, boardStageRecord, boardStagesForItem, sameBoardActor } from './board-read'
import { boardRefusal } from './board-refusals'
import {
  addOutputsToStage,
  historyLine,
  itemApplied,
  refuseBoard,
  withAnyItem,
  withOpenItem,
  type BoardRuling,
  type BoardStep
} from './board-step'

type Command<K extends BoardCommand['op']> = Extract<BoardCommand, { op: K }>

const STATUS_WORDS = { todo: 'To do', in_progress: 'In progress', blocked: 'Blocked' } as const

export function boardReasonRefusal(reason: string | undefined, label: string): BoardRefusal | undefined {
  if (!reason?.trim()) return boardRefusal('needs_reason')
  return boardTextOverLimit(label, reason, BOARD_LIMITS.textChars)
}

export function createBoardItem(step: BoardStep, command: Command<'create'>): BoardRuling {
  const { board, actor, context } = step
  const title = command.title.trim()
  const description = command.description?.trim() ?? ''
  if (!title) return refuseBoard('needs_title')
  const over = titleOrDescriptionOverLimit(title, description)
  if (over) return { refused: over }
  const type = command.typeId === undefined ? board.types[0] : board.types.find((t) => t.id === command.typeId)
  if (!type) return refuseBoard('no_such_type')
  const draft: BoardItem = {
    id: context.newId,
    number: board.nextNumber,
    title,
    description,
    typeId: type.id,
    stageId: '',
    status: 'todo',
    createdBy: actor,
    createdAt: context.at,
    updatedAt: context.at,
    stages: {},
    links: []
  }
  const firstStage = boardStagesForItem(board, draft)[0] ?? board.stages[0]
  if (!firstStage) return refuseBoard('no_stages')
  const item = { ...draft, stageId: firstStage.id }
  const grown = { ...board, nextNumber: board.nextNumber + 1, items: [item, ...board.items] }
  return itemApplied({ ...step, board: grown }, item, [historyLine(step, item, 'Created')])
}

export function editBoardItem(step: BoardStep, command: Command<'edit'>): BoardRuling {
  return withAnyItem(step, command.itemNumber, (item) => {
    const title = command.title?.trim() ?? item.title
    const description = command.description?.trim() ?? item.description
    if (!title) return refuseBoard('needs_title')
    const over = titleOrDescriptionOverLimit(title, description)
    if (over) return { refused: over }
    return itemApplied(step, { ...item, title, description }, [historyLine(step, item, 'Edited')])
  })
}

export function reorderBoardItem(step: BoardStep, command: Command<'reorder'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => {
    const rest = step.board.items.filter((i) => i.id !== item.id)
    const at = reorderIndex(rest, item, command.beforeNumber) ?? step.board.items.indexOf(item)
    if (at < 0) return refuseBoard('other_stage')
    rest.splice(at, 0, item)
    return itemApplied({ ...step, board: { ...step.board, items: rest } }, item, [historyLine(step, item, 'Reordered')])
  })
}

export function takeBoardItem(step: BoardStep, command: Command<'take'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => {
    if (item.holder && !sameBoardActor(item.holder, step.actor))
      return refuseBoard('held_by_other', `It is held by ${boardActorName(item.holder)}.`)
    return itemApplied(step, { ...item, holder: step.actor }, [historyLine(step, item, 'Took it')])
  })
}

export function giveUpBoardItem(step: BoardStep, command: Command<'give_up'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => {
    if (!item.holder || !sameBoardActor(item.holder, step.actor)) return refuseBoard('not_holder')
    return itemApplied(step, { ...item, holder: undefined }, [historyLine(step, item, 'Gave it up')])
  })
}

export function assignBoardItem(step: BoardStep, command: Command<'assign'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => {
    const holder = command.holder ?? undefined
    const action = holder ? `Assigned to ${holder.kind === 'user' ? 'You' : holder.name}` : 'Unassigned'
    return itemApplied(step, { ...item, holder }, [historyLine(step, item, action)])
  })
}

export function setBoardItemStatus(step: BoardStep, command: Command<'set_status'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => {
    if (item.status === 'in_review') return refuseBoard('waiting_for_review')
    const blocked = command.status === 'blocked'
    const over = blocked ? boardReasonRefusal(command.reason, 'The reason') : undefined
    if (over) return { refused: over }
    const reason = blocked ? command.reason?.trim() : undefined
    const line = historyLine(step, item, `Status: ${STATUS_WORDS[command.status]}`, reason)
    return itemApplied(step, { ...item, status: command.status, blockedReason: reason }, [line])
  })
}

export function noteOnBoardItem(step: BoardStep, command: Command<'note'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => {
    if (command.outputs.length === 0) return refuseBoard('needs_output')
    const over = boardOutputsOverLimit(boardStageRecord(item, item.stageId).outputs.length, command.outputs)
    if (over) return { refused: over }
    const line = historyLine(step, item, `Noted on ${boardStageName(step.board, item.stageId)}`)
    return itemApplied(step, addOutputsToStage(item, command.outputs), [line])
  })
}

export function cancelBoardItem(step: BoardStep, command: Command<'cancel'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => {
    const over = boardReasonRefusal(command.reason, 'The reason')
    if (over) return { refused: over }
    const reason = command.reason.trim()
    const closed = { kind: 'cancelled', at: step.context.at, reason } as const
    return itemApplied(step, { ...item, closed, holder: undefined }, [historyLine(step, item, 'Cancelled', reason)])
  })
}

export function reopenBoardItem(step: BoardStep, command: Command<'reopen'>): BoardRuling {
  return withAnyItem(step, command.itemNumber, (item) => {
    if (!item.closed) return refuseBoard('not_closed')
    return itemApplied(step, { ...item, closed: undefined, status: 'in_progress' }, [historyLine(step, item, 'Reopened')])
  })
}

export function deleteBoardItem(step: BoardStep, command: Command<'delete'>): BoardRuling {
  return withAnyItem(step, command.itemNumber, (item) => ({
    board: { ...step.board, items: step.board.items.filter((i) => i.id !== item.id) },
    lines: [historyLine(step, item, 'Deleted')],
    change: { kind: 'removed', itemId: item.id },
    itemNumber: item.number
  }))
}

function titleOrDescriptionOverLimit(title: string, description: string): BoardRefusal | undefined {
  return (
    boardTextOverLimit('The title', title, BOARD_LIMITS.titleChars) ??
    boardTextOverLimit('The description', description, BOARD_LIMITS.textChars)
  )
}

function reorderIndex(rest: BoardItem[], item: BoardItem, beforeNumber: number | undefined): number | undefined {
  const sameStage = (i: BoardItem): boolean => !i.closed && i.stageId === item.stageId
  if (beforeNumber === undefined) {
    const last = rest.map(sameStage).lastIndexOf(true)
    return last < 0 ? undefined : last + 1
  }
  const before = rest.find((i) => i.number === beforeNumber)
  return before && sameStage(before) ? rest.indexOf(before) : -1
}
