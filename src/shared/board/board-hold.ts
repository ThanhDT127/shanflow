// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardCommand, BoardHistoryLine } from '@shared/protocol'
import { heldByOther } from './board-items'
import { BOARD_LIMITS, boardTextOverLimit } from './board-limits'
import { boardItemByNumber } from './board-read'
import { historyLine, itemAppliedUnlinked, refuseBoard, withOpenItem, type BoardRuling, type BoardStep } from './board-step'

type Command<K extends BoardCommand['op']> = Extract<BoardCommand, { op: K }>

const PUT_ON_HOLD = 'Put it on hold'
const TOOK_OFF_HOLD = 'Took it off hold'

const WORKS_ON_HOLD: ReadonlySet<BoardCommand['op']> = new Set<BoardCommand['op']>([
  'take_off_hold',
  'edit',
  'note',
  'remove_output',
  'reorder',
  'cancel',
  'delete'
])

export function putBoardItemOnHold(step: BoardStep, command: Command<'put_on_hold'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => {
    const refused = step.actor.kind === 'session' ? heldByOther(step, item) : undefined
    if (refused) return refused
    const reason = command.reason?.trim() || undefined
    const over = boardTextOverLimit('The reason', reason, BOARD_LIMITS.textChars)
    if (over) return { refused: over }
    const hold = { by: step.actor, at: step.context.at, ...(reason ? { reason } : {}) }
    return itemAppliedUnlinked(step, { ...item, hold }, [historyLine(step, item, PUT_ON_HOLD, reason)])
  })
}

export function takeBoardItemOffHold(step: BoardStep, command: Command<'take_off_hold'>): BoardRuling {
  return withOpenItem(step, command.itemNumber, (item) => {
    if (!item.hold) return refuseBoard('not_on_hold')
    const refused = step.actor.kind === 'session' ? heldByOther(step, item) : undefined
    return refused ?? itemAppliedUnlinked(step, { ...item, hold: undefined }, [historyLine(step, item, TOOK_OFF_HOLD)])
  })
}

export function boardHoldRefusal(board: Board, command: BoardCommand): BoardRuling | undefined {
  const retypes = command.op === 'edit' && command.typeId !== undefined
  if (!('itemNumber' in command) || (WORKS_ON_HOLD.has(command.op) && !retypes)) return undefined
  const item = boardItemByNumber(board, command.itemNumber)
  return item?.hold && !item.closed ? refuseBoard('on_hold') : undefined
}

export function boardHoldLine({ action }: BoardHistoryLine): 'put' | 'taken' | undefined {
  if (action === PUT_ON_HOLD) return 'put'
  return action === TOOK_OFF_HOLD ? 'taken' : undefined
}
