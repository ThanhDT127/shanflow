// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createContext, useContext } from 'react'
import { useStore as useZustandStore, type StoreApi } from 'zustand'
import type { AgentEngine, BoardHistoryLine, ProjectId, Session } from '@shared/protocol'
import { sessionEngine } from '@shared/engines'
import type { BoardSurfaceSlice } from '../../store/slices/board-surface'

export type BoardSurface = Pick<
  BoardSurfaceSlice,
  | 'boardItemOpen'
  | 'boardNewOpen'
  | 'boardFilter'
  | 'boardView'
  | 'boardForm'
  | 'boardNotice'
  | 'openBoardItem'
  | 'setBoardNewOpen'
  | 'setBoardFilter'
  | 'setBoardView'
  | 'setBoardForm'
  | 'clearBoardNotice'
  | 'actOnBoard'
>

export interface BoardHostState extends BoardSurface {
  readonly sessions: readonly Session[]
}

export type BoardHostStore = Pick<StoreApi<BoardHostState>, 'getState' | 'getInitialState' | 'subscribe'>

export type BoardLive = 'run' | 'wait' | 'idle'

export interface BoardHost {
  readonly store: BoardHostStore
  readonly projectId: ProjectId | null
  live(s: BoardHostState, sessionId: string): BoardLive
  history(itemId: string, limit?: number): Promise<BoardHistoryLine[]>
  openSession(sessionId: string): void
  openSettings(): void
  openFile(path: string): void
  showFolder(path: string): void
}

const BoardHostContext = createContext<BoardHost | null>(null)

export const BoardHostProvider = BoardHostContext.Provider

export function useBoardHost(): BoardHost {
  return useContext(BoardHostContext)!
}

export function boardSessionEngine(s: BoardHostState, sessionId: string): AgentEngine {
  const session = s.sessions.find((x) => x.id === sessionId)
  return session ? sessionEngine(session) : 'claude'
}

export interface ProjectSession {
  readonly id: string
  readonly title: string
  readonly engine: AgentEngine
}

export function useProjectSessions(): ProjectSession[] {
  const { projectId, store } = useBoardHost()
  const sessions = useZustandStore(store, (s) => s.sessions)
  return sessions.filter((x) => x.projectId === projectId).map((x) => ({ id: x.id, title: x.title, engine: sessionEngine(x) }))
}

export function useBoard<U>(selector: (s: BoardHostState) => U): U {
  return useZustandStore(useBoardHost().store, selector)
}
