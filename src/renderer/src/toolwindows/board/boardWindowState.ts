// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { create } from 'zustand'
import { asProjectId, type Board, type ProjectId, type ToolPush } from '@shared/protocol'
import { boardWithChange, openItemAfterChange } from '../../components/board/board-change'
import { NO_BOARD_FILTER } from '../../components/board/board-filter'
import type { BoardHostState } from '../../components/board/board-host'

export interface BoardWindowState extends BoardHostState {
  projectId: ProjectId | null
  projectName: string
  projectPath: string
  board: Board | null
}

export const useBoardWindow = create<BoardWindowState>((set, get) => ({
  projectId: null,
  projectName: '',
  projectPath: '',
  board: null,
  sessions: [],
  boardItemOpen: null,
  boardNewOpen: false,
  boardFilter: NO_BOARD_FILTER,
  boardView: 'board',
  boardForm: null,
  boardNotice: null,
  openBoardItem: (boardItemOpen) => set({ boardItemOpen, ...(boardItemOpen === null ? {} : { boardView: 'board' as const }) }),
  setBoardNewOpen: (boardNewOpen) => set({ boardNewOpen }),
  setBoardFilter: (patch) => set({ boardFilter: { ...get().boardFilter, ...patch } }),
  setBoardView: (boardView) => set({ boardView }),
  setBoardForm: (boardForm) => set({ boardForm }),
  clearBoardNotice: () => set({ boardNotice: null }),
  actOnBoard: async (command) => {
    const projectId = get().projectId
    if (!projectId) return false
    const result = await window.api.boardApply(projectId, command)
    set({ boardNotice: result.ok ? null : result.refusal.message })
    return result.ok
  }
}))

const set = useBoardWindow.setState
const get = useBoardWindow.getState

function hydrate(projectId: ProjectId): void {
  const still = (): boolean => get().projectId === projectId
  void window.api.boardGet(projectId).then((board) => still() && set({ board }))
  void window.api.listProjects().then((projects) => {
    const project = projects.find((p) => p.id === projectId)
    if (still()) set({ projectName: project?.name ?? '', projectPath: project?.path ?? '' })
  })
  readSessions(projectId)
}

function readSessions(projectId: ProjectId): void {
  void window.api.listSessions().then((sessions) => get().projectId === projectId && set({ sessions: sessions.filter((x) => x.projectId === projectId) }))
}

export function rereadSessionsOnFocus(): () => void {
  const onFocus = (): void => {
    const projectId = get().projectId
    if (projectId) readSessions(projectId)
  }
  window.addEventListener('focus', onFocus)
  return () => window.removeEventListener('focus', onFocus)
}

export function applyBoardPush(push: ToolPush): void {
  if (push.tool !== 'board') return
  if (push.kind === 'bound') {
    if (push.scope.kind !== 'project' || push.scope.projectId === get().projectId) return
    const projectId = asProjectId(push.scope.projectId)
    set({ ...useBoardWindow.getInitialState(), projectId })
    return hydrate(projectId)
  }
  if (push.kind === 'open') return get().openBoardItem(push.itemNumber)
  const board = get().board
  if (board) set({ board: boardWithChange(board, push.change), boardItemOpen: openItemAfterChange(board, push.change, get().boardItemOpen) })
}
