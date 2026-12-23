// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { z } from 'zod'
import type { Board, BoardCommand, BoardItem } from '@shared/protocol'
import { boardActorName, boardItemByNumber, boardItemReviewer, boardStageName, boardTypeOf, sameName } from '@shared/board/board-read'
import { applyBoardTool, boardStageIdOf, boardTypeIdOf, type BoardCaller } from './board-tool-call'
import type { FINISH_SHAPE, REVIEW_SHAPE, UPDATE_SHAPE } from './board-tool-defs'
import { BOARD_STATUS_WORDS, boardStatusUnderHold } from './board-tool-text'
import { BOARD_TEXT_FIELDS, boardUserTextReplaced } from './board-user-text'

type UpdateArgs = z.infer<z.ZodObject<typeof UPDATE_SHAPE>>

type ChangeArgs = UpdateArgs & { op: Exclude<UpdateArgs['op'], 'assign' | 'move_back' | 'edit'> }

const quote = (text: string): string => JSON.stringify(text)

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

const stageArg = (board: Board, stage: string | undefined): string | undefined => (stage === undefined ? undefined : boardStageIdOf(board, stage))

function outputStageName(board: Board, itemNumber: number, output: number | undefined): string {
  const stages = Object.entries(boardItemByNumber(board, itemNumber)?.stages ?? {})
  const [stageId = ''] = stages.find(([, record]) => record.outputs.some((o) => o.n === output)) ?? []
  return boardStageName(board, stageId)
}

function assignReply(caller: BoardCaller, itemNumber: number, session: string | undefined): string {
  if (session === undefined) return 'Error: op assign needs a session: its name or id.'
  const sessions = caller.projectSessions()
  const byId = sessions.find((s) => s.id === session)
  const named = byId ? [byId] : sessions.filter((s) => sameName(s.title, session))
  const [only, ...others] = named
  if (!only) return `This project has no session ${quote(session)}.`
  if (others.length > 0)
    return `Several sessions in this project are named ${quote(session)}. Give the id of the one you mean: ${named.map((s) => s.id).join(', ')}.`
  const holder = { kind: 'session' as const, sessionId: only.id, name: only.title }
  return applyBoardTool(caller, { op: 'assign', itemNumber, holder }, () => `Assigned #${itemNumber} to ${quote(holder.name)}.\nThe board didn't tell it.`)
}

function moveBackReply(caller: BoardCaller, { number, stage = '', reason = '' }: UpdateArgs): string {
  const toStageId = boardStageIdOf(caller.core.get(caller.projectId), stage)
  return applyBoardTool(
    caller,
    { op: 'move_back', itemNumber: number, toStageId, reason },
    (board) => `Moved #${number} back to ${boardStageName(board, toStageId)}: ${quote(reason)}.\nIt is To do and nobody holds it. The board told nobody.`
  )
}

function retypedLines(board: Board, before: BoardItem, after: BoardItem): string[] {
  if (before.typeId === after.typeId) return []
  const stage = boardStageName(board, after.stageId)
  return [before.stageId === after.stageId ? `It stays in ${stage}.` : `It moved to ${stage}: To do, and nobody holds it.`]
}

function editReply(caller: BoardCaller, { number, title, description, type }: UpdateArgs): string {
  if (title === undefined && description === undefined && type === undefined) return 'Error: op edit needs a title, a description or a type.'
  const { core, projectId } = caller
  const was = core.get(projectId)
  const before = boardItemByNumber(was, number)
  const history = before ? core.history(projectId, before.id) : []
  const typeId = type === undefined ? undefined : boardTypeIdOf(was, type)
  return applyBoardTool(caller, { op: 'edit', itemNumber: number, title, description, typeId }, (board) => {
    const after = boardItemByNumber(board, number)
    if (!before || !after) return ''
    const changed = BOARD_TEXT_FIELDS.filter((field) => before[field] !== after[field])
    const moved = retypedLines(board, before, after)
    const what = [...(changed.length ? [changed.join(' and ')] : []), ...(moved.length ? [`type, now ${quote(boardTypeOf(board, after)!.name)}`] : [])]
    if (what.length === 0) return `#${number} already says that, so nothing changed.`
    return [`Edited #${number}: ${what.join('; ')}.`, ...moved, ...boardUserTextReplaced(before, history, changed)].join('\n')
  })
}

function updateCommand(board: Board, a: ChangeArgs): BoardCommand {
  const itemNumber = a.number
  switch (a.op) {
    case 'take':
      return { op: 'take', itemNumber }
    case 'give_up':
      return { op: 'give_up', itemNumber }
    case 'status':
      return { op: 'set_status', itemNumber, status: a.status ?? 'in_progress', reason: a.reason }
    case 'put_on_hold':
      return { op: 'put_on_hold', itemNumber, reason: a.reason }
    case 'take_off_hold':
      return { op: 'take_off_hold', itemNumber }
    case 'note':
      return { op: 'note', itemNumber, outputs: a.outputs ?? [], stageId: stageArg(board, a.stage) }
    case 'remove_output':
      return { op: 'remove_output', itemNumber, outputs: a.output === undefined ? [] : [a.output] }
    case 'skip':
      return { op: 'skip', itemNumber, stageId: boardStageIdOf(board, a.stage ?? ''), reason: a.reason ?? '' }
  }
}

function statusSet({ number, op, status = 'in_progress', reason }: ChangeArgs): string {
  const is = op === 'put_on_hold' ? 'on_hold' : status
  const why = is === 'on_hold' || is === 'blocked' ? reason?.trim() : undefined
  return `#${number} is ${BOARD_STATUS_WORDS[is]}${why ? `: ${quote(why)}` : ''}.`
}

function updateDone(a: ChangeArgs, before: Board, board: Board): string {
  const n = a.number
  switch (a.op) {
    case 'take':
      return `You hold #${n}.`
    case 'give_up':
      return `You no longer hold #${n}.`
    case 'status':
    case 'put_on_hold':
      return statusSet(a)
    case 'take_off_hold':
      return `Took #${n} off hold.\nIt is ${boardStatusUnderHold(boardItemByNumber(board, n)!)}`
    case 'note':
      return `Noted ${plural(a.outputs?.length ?? 0, 'output')} on #${n} in ${boardStageName(board, stageArg(board, a.stage) ?? boardItemByNumber(board, n)?.stageId ?? '')}.`
    case 'remove_output':
      return `Removed output ${a.output} from #${n} in ${outputStageName(before, n, a.output)}.`
    case 'skip':
      return `Skipped ${boardStageName(board, boardStageIdOf(board, a.stage ?? ''))} on #${n}: ${quote(a.reason ?? '')}.`
  }
}

export function updateReply(caller: BoardCaller, a: UpdateArgs): string {
  const { op } = a
  if (op === 'assign') return assignReply(caller, a.number, a.session)
  if (op === 'move_back') return moveBackReply(caller, a)
  if (op === 'edit') return editReply(caller, a)
  if (op === 'status' && a.status === undefined) return 'Error: op status needs a status: todo, in_progress or blocked.'
  if (op === 'remove_output' && a.output === undefined) return 'Error: op remove_output needs an output: its number in board_read.'
  const before = caller.core.get(caller.projectId)
  const change: ChangeArgs = { ...a, op }
  return applyBoardTool(caller, updateCommand(before, change), (board) => updateDone(change, before, board))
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
