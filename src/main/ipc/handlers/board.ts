// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardCommand } from '@shared/protocol'
import { BOARD_USER } from '@shared/board/board-defaults'
import { openBoardInWindow } from '../../windows/board-window'
import type { HandlerContext, HandlersFor } from '../handler-context'

export function boardHandlers(ctx: HandlerContext): HandlersFor<'boardGet' | 'boardHistory' | 'boardApply' | 'openBoardInWindow'> {
  return {
    boardGet: (projectId: string) => ctx.board.get(projectId),
    boardHistory: (projectId: string, itemId: string, limit?: number) => ctx.board.history(projectId, itemId, limit),
    boardApply: (projectId: string, command: BoardCommand) => ctx.board.apply(BOARD_USER, projectId, command),
    openBoardInWindow: (projectId: string, itemNumber: number) => openBoardInWindow(ctx.toolWindows, projectId, itemNumber, 'focus')
  }
}
