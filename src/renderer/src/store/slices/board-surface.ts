// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardCommand, InAppPlacement, ProjectId } from '@shared/protocol'
import { boardDocked, boardOnScreen } from '../dock-visibility'
import { registerToolSlot } from '../tool-slot'
import { toolInWindow } from '../tool-scope'
import type { State } from '../types'
import { trace } from '../../components/lib/trace'
import type { PlacementMode } from '../../components/lib/placement/mode'
import { NO_BOARD_FILTER, type BoardFilter } from '../../components/board/board-filter'
import type { Slice, StoreGet } from './kit'

const log = trace('store')
const api = window.api

export type BoardOverlay = 'float' | 'full'

export type BoardView = 'board' | 'done'

export interface BoardFormAt {
  readonly x: number
  readonly y: number
  readonly fromKeyboard?: boolean
}

export type BoardForm =
  | { kind: 'edit' | 'block' | 'cancel' | 'skip' | 'note'; itemNumber: number; at: BoardFormAt; stageId?: string | undefined }
  | { kind: 'finish'; itemNumber: number; toStageId: string; at: BoardFormAt }
  | { kind: 'delete'; itemNumber: number }
  | { kind: 'off' }

export interface BoardSurfaceSlice {
  boardAt: BoardOverlay | null
  boardItemOpen: number | null
  boardNewOpen: boolean
  boardFilter: BoardFilter
  boardView: BoardView
  boardForm: BoardForm | null
  boardNotice: string | null

  setBoardAt(at: BoardOverlay | null): void
  toggleBoardFacet(): void
  placeBoard(m: PlacementMode): void
  closeBoard(): void
  openBoardItem(itemNumber: number | null): void
  showBoardItem(itemNumber: number): void
  setBoardNewOpen(open: boolean): void
  setBoardFilter(patch: Partial<BoardFilter>): void
  setBoardView(view: BoardView): void
  setBoardForm(form: BoardForm | null): void
  clearBoardNotice(): void
  actOnBoard(command: BoardCommand): Promise<boolean>
}

export const boardProjectId = (s: Pick<State, 'sessions' | 'activeId'>): ProjectId | null =>
  s.sessions.find((x) => x.id === s.activeId)?.projectId ?? null

function showBoardAt(s: State, at: InAppPlacement): void {
  if (at === 'dock') {
    s.setBoardAt(null)
    return s.revealFacet('board')
  }
  if (boardDocked(s)) s.toggleDockCollapsed()
  s.showSide()
  s.setBoardAt(at)
}

function hideBoard(s: State): void {
  s.setBoardAt(null)
  if (boardDocked(s)) s.toggleDockCollapsed()
}

registerToolSlot('board', { show: showBoardAt, hide: hideBoard })

function answerOpenRequest(get: StoreGet): void {
  const s = get()
  const request = s.boardOpenRequest!
  s.clearBoardOpenRequest()
  if (request.projectId !== boardProjectId(s)) return
  log('board.open', { itemNumber: request.itemNumber })
  if (!boardOnScreen(s)) s.summonTool('board')
  if (request.itemNumber !== undefined) get().openBoardItem(request.itemNumber)
}

function loadActiveBoard(get: StoreGet): void {
  const s = get()
  const projectId = boardProjectId(s)
  if (projectId && !s.boards[projectId]) void s.loadBoard(projectId)
}

const FRESH_SURFACE = { boardItemOpen: null, boardFilter: NO_BOARD_FILTER, boardNotice: null, boardView: 'board', boardForm: null, boardNewOpen: false } as const

export const createBoardSurfaceSlice: Slice<BoardSurfaceSlice> = (set, get, store) => {
  let shownProject: ProjectId | null = null
  store.subscribe((s, prev) => {
    const projectId = s.activeId === prev.activeId ? null : boardProjectId(s)
    if (projectId && projectId !== shownProject) {
      if (shownProject) set(FRESH_SURFACE)
      shownProject = projectId
    }
    if (s.boardOpenRequest && s.boardOpenRequest !== prev.boardOpenRequest) answerOpenRequest(get)
    if (s.activeId !== prev.activeId) loadActiveBoard(get)
  })
  return {
    boardAt: null,
    boardItemOpen: null,
    boardNewOpen: false,
    boardFilter: NO_BOARD_FILTER,
    boardView: 'board',
    boardForm: null,
    boardNotice: null,

    setBoardAt: (boardAt) => {
      if (get().boardAt !== boardAt) set({ boardAt })
    },
    toggleBoardFacet: () => {
      const s = get()
      if (s.pressHeldTool('board')) return
      const onBoard = boardOnScreen({ ...s, sideHidden: false })
      if (onBoard && s.sideHidden) return s.showSide()
      log('board.toggle', { action: onBoard ? 'close' : 'open' })
      if (onBoard) s.dismissTool('board')
      else s.summonTool('board')
    },
    placeBoard: (m) => {
      log('board.place', { to: m })
      if (m === 'window') void get().placeToolWindow('board')
      else if (m === 'float' || m === 'full') get().summonTool('board', m)
      else get().summonTool('board', 'dock')
    },
    closeBoard: () => {
      log('board.close')
      get().dismissTool('board')
    },
    showBoardItem: (itemNumber) => {
      const s = get()
      const projectId = boardProjectId(s)
      if (projectId && toolInWindow(s, 'board')) return void api.openBoardInWindow(projectId, itemNumber)
      if (!boardOnScreen(s)) s.summonTool('board')
      s.openBoardItem(itemNumber)
    },
    openBoardItem: (boardItemOpen) => set({ boardItemOpen, ...(boardItemOpen === null ? {} : { boardView: 'board' as const }) }),
    setBoardNewOpen: (boardNewOpen) => set({ boardNewOpen }),
    setBoardFilter: (patch) => set({ boardFilter: { ...get().boardFilter, ...patch } }),
    setBoardView: (boardView) => set({ boardView }),
    setBoardForm: (boardForm) => set({ boardForm }),
    clearBoardNotice: () => set({ boardNotice: null }),
    actOnBoard: async (command) => {
      const projectId = boardProjectId(get())
      if (!projectId) return false
      const result = await get().applyBoardCommand(projectId, command)
      set({ boardNotice: result.ok ? null : result.refusal.message })
      return result.ok
    }
  }
}
