// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { z } from 'zod'
import type { Board, BoardCommand } from '@shared/protocol'
import { boardActorName, boardItemByNumber, boardItemReviewer, boardStageName } from '@shared/board/board-read'
import { applyBoardTool, boardStageIdOf, type BoardCaller } from './board-tool-call'
import type { FINISH_SHAPE, REVIEW_SHAPE, UPDATE_SHAPE } from './board-tool-defs'
import { BOARD_STATUS_WORDS } from './board-tool-text'

type UpdateArgs = z.infer<z.ZodObject<typeof UPDATE_SHAPE>>

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`

function currentStageName(caller: BoardCaller, itemNumber: number): string {
  const board = caller.core.get(caller.projectId)
  const item = boardItemByNumber(board, itemNumber)
  return item ? boardStageName(board, item.stageId) : ''
}

function whereNow(board: Board, itemNumber: number): string {
  const item = boardItemByNumber(board, itemNumber)
  if (!item || item.closed) return 'it is done.'
  if (item.status !== 'in_review') return `it moved to ${boardStageName(board, item.stageId)}.`
  return `it waits for review by ${boardActorName(boardItemReviewer(board, item))}.`
}

function updateCommand(caller: BoardCaller, a: UpdateArgs): BoardCommand {
  const itemNumber = a.number
  switch (a.op) {
    case 'take':
      return { op: 'take', itemNumber }
    case 'give_up':
      return { op: 'give_up', itemNumber }
    case 'status':
      return { op: 'set_status', itemNumber, status: a.status ?? 'in_progress', reason: a.reason }
    case 'note':
      return { op: 'note', itemNumber, outputs: a.outputs ?? [] }
    case 'skip':
      return { op: 'skip', itemNumber, stageId: boardStageIdOf(caller.core.get(caller.projectId), a.stage ?? ''), reason: a.reason ?? '' }
  }
}

const quote = (text: string): string => JSON.stringify(text)

function updateDone(a: UpdateArgs, board: Board): string {
  const n = a.number
  switch (a.op) {
    case 'take':
      return `You hold #${n}.`
    case 'give_up':
      return `You no longer hold #${n}.`
    case 'status':
      return `#${n} is ${BOARD_STATUS_WORDS[a.status ?? 'in_progress']}${a.status === 'blocked' && a.reason ? `: ${quote(a.reason)}` : ''}.`
    case 'note':
      return `Noted ${plural(a.outputs?.length ?? 0, 'output')} on #${n} in ${boardStageName(board, boardItemByNumber(board, n)?.stageId ?? '')}.`
    case 'skip':
      return `Skipped ${boardStageName(board, boardStageIdOf(board, a.stage ?? ''))} on #${n}: ${quote(a.reason ?? '')}.`
  }
}

export function updateReply(caller: BoardCaller, a: UpdateArgs): string {
  if (a.op === 'status' && a.status === undefined) return 'Error: op status needs a status: todo, in_progress or blocked.'
  return applyBoardTool(caller, updateCommand(caller, a), (board) => updateDone(a, board))
}

export function finishReply(caller: BoardCaller, a: z.infer<z.ZodObject<typeof FINISH_SHAPE>>): string {
  const stage = currentStageName(caller, a.number)
  const command: BoardCommand = { op: 'finish', itemNumber: a.number, outputs: a.outputs }
  return applyBoardTool(caller, command, (board) => `Finished ${stage} on #${a.number}: ${whereNow(board, a.number)}`)
}

export function reviewReply(caller: BoardCaller, a: z.infer<z.ZodObject<typeof REVIEW_SHAPE>>): string {
  const stage = currentStageName(caller, a.number)
  if (a.verdict === 'send_back') {
    const command: BoardCommand = { op: 'send_back', itemNumber: a.number, comment: a.comment ?? '' }
    return applyBoardTool(caller, command, () => `Sent ${stage} on #${a.number} back.`)
  }
  const command: BoardCommand = { op: 'approve', itemNumber: a.number, comment: a.comment }
  return applyBoardTool(caller, command, (board) => `Approved ${stage} on #${a.number}: ${whereNow(board, a.number)}`)
}
