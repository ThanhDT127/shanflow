// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardActor, BoardCommand } from '@shared/protocol'
import type { BoardCore } from './board-core'

export interface BoardCaller {
  core: BoardCore
  projectId: string
  sessionId: string
  actor: BoardActor
}

export const sameName = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase()

export const boardStageIdOf = (board: Board, name: string): string =>
  board.stages.find((s) => s.id === name || sameName(s.name, name))?.id ?? name

export const boardTypeIdOf = (board: Board, name: string): string =>
  board.types.find((t) => t.id === name || sameName(t.name, name))?.id ?? name

export function applyBoardTool(caller: BoardCaller, command: BoardCommand, reply: (board: Board, itemNumber: number) => string): string {
  const result = caller.core.apply(caller.actor, caller.projectId, command)
  if (!result.ok) return result.refusal.message
  return reply(caller.core.get(caller.projectId), result.itemNumber ?? 0)
}
