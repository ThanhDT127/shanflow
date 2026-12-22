// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardApplyResult, BoardCommand, BoardHistoryLine } from '@shared/protocol'
import { boardWithChange, openItemAfterChange } from '../../components/board/board-change'
import { trace } from '../../components/lib/trace'
import { boardProjectId } from './board-surface'
import type { EventHandlers, Slice } from './kit'

const api = window.api
const log = trace('store')
const evlog = trace('event')

export interface BoardOpenRequest {
  readonly projectId: string
  readonly itemNumber?: number | undefined
}

export interface BoardSlice {
  boards: Record<string, Board>
  boardOpenRequest: BoardOpenRequest | null
  loadBoard(projectId: string): Promise<void>
  applyBoardCommand(projectId: string, command: BoardCommand): Promise<BoardApplyResult>
  loadBoardHistory(projectId: string, itemId: string, limit?: number): Promise<BoardHistoryLine[]>
  clearBoardOpenRequest(): void
}

export const createBoardSlice: Slice<BoardSlice> = (set) => ({
  boards: {},
  boardOpenRequest: null,

  loadBoard: async (projectId) => {
    try {
      const board = await api.boardGet(projectId)
      set((s) => ({ boards: { ...s.boards, [projectId]: board } }))
    } catch (err) {
      log.warn('loadBoard.err', { projectId, err: String(err) })
    }
  },

  applyBoardCommand: (projectId, command) => {
    log('applyBoardCommand', { projectId, op: command.op })
    return api.boardApply(projectId, command)
  },

  loadBoardHistory: (projectId, itemId, limit) => api.boardHistory(projectId, itemId, limit),

  clearBoardOpenRequest: () => set({ boardOpenRequest: null })
})

export const boardEvents: EventHandlers<'board.changed' | 'board.open'> = {
  'board.changed': (set, _get, e) => {
    evlog('board.changed', { projectId: e.projectId, kind: e.change.kind })
    set((s) => {
      const board = s.boards[e.projectId]
      if (!board) return s
      const shown = boardProjectId(s) === e.projectId
      const boardItemOpen = shown ? openItemAfterChange(board, e.change, s.boardItemOpen) : s.boardItemOpen
      return { boards: { ...s.boards, [e.projectId]: boardWithChange(board, e.change) }, boardItemOpen }
    })
  },

  'board.open': (set, _get, e) => {
    evlog('board.open', { projectId: e.projectId, itemNumber: e.itemNumber })
    set({ boardOpenRequest: { projectId: e.projectId, itemNumber: e.itemNumber } })
  }
}
