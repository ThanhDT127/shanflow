// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardActor, BoardCommand, Session } from '@shared/protocol'
import { boardActorName, boardItemByNumber, sameName } from '@shared/board/board-read'
import type { BoardCore } from './board-core'
import { boardStamp } from './board-user-text'

export interface BoardCaller {
  core: BoardCore
  projectId: string
  sessionId: string
  actor: BoardActor
  projectSessions(): Session[]
}

export const boardStageIdOf = (board: Board, name: string): string =>
  board.stages.find((s) => s.id === name || sameName(s.name, name))?.id ?? name

export const boardTypeIdOf = (board: Board, name: string): string =>
  board.types.find((t) => t.id === name || sameName(t.name, name))?.id ?? name

function onHoldText({ core, projectId }: BoardCaller, command: BoardCommand): string {
  const item = 'itemNumber' in command ? boardItemByNumber(core.get(projectId), command.itemNumber) : undefined
  if (!item?.hold) return ''
  const { by, at, reason } = item.hold
  const who = by.kind === 'user' ? 'The user' : boardActorName(by)
  const why = reason ? `: ${JSON.stringify(reason)}` : ''
  return `#${item.number} is on hold. ${who} parked it, ${boardStamp(at)}${why}. Leave it unless the user asks to resume it.`
}

export function applyBoardTool(caller: BoardCaller, command: BoardCommand, reply: (board: Board, itemNumber: number) => string): string {
  const result = caller.core.apply(caller.actor, caller.projectId, command)
  if (!result.ok) return result.refusal.reason === 'on_hold' ? onHoldText(caller, command) : result.refusal.message
  return reply(caller.core.get(caller.projectId), result.itemNumber ?? 0)
}
