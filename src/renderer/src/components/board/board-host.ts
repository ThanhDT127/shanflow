// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createContext, useContext } from 'react'
import { useStore as useZustandStore, type StoreApi } from 'zustand'
import type { AgentEngine, Board, BoardHistoryLine, ProjectChange, ProjectId, Session } from '@shared/protocol'
import { boardTopicCount } from '@shared/board/board-read'
import { sessionEngine } from '@shared/engines'
import type { BoardSurfaceSlice } from '../../store/slices/board-surface'
import { useT } from '../../i18n'

export type BoardSurface = Pick<
  BoardSurfaceSlice,
  | 'boardItemOpen'
  | 'boardFilter'
  | 'boardView'
  | 'boardForm'
  | 'boardNotice'
  | 'openBoardItem'
  | 'setBoardFilter'
  | 'setBoardView'
  | 'setBoardForm'
  | 'clearBoardNotice'
  | 'askBoard'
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
  board(): Board | null | undefined
  live(s: BoardHostState, sessionId: string): BoardLive
  history(itemId: string, limit?: number): Promise<BoardHistoryLine[]>
  openSession(sessionId: string): void
  openSettings(): void
  openFile(path: string): void
  openChange(change: ProjectChange): void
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
}

export function useProjectSessions(): ProjectSession[] {
  const { projectId, store } = useBoardHost()
  const sessions = useZustandStore(store, (s) => s.sessions)
  return sessions.filter((x) => x.projectId === projectId).map((x) => ({ id: x.id, title: x.title }))
}

export function useBoard<U>(selector: (s: BoardHostState) => U): U {
  return useZustandStore(useBoardHost().store, selector)
}

export function useBoardTopicDone(topicId: string): string {
  const t = useT()
  const host = useBoardHost()
  const read = (part: 'done' | 'total' | 'onHold') => () => {
    const board = host.board()
    return board ? boardTopicCount(board, topicId)[part] : 0
  }
  const done = useBoard(read('done'))
  const total = useBoard(read('total'))
  const onHold = useBoard(read('onHold'))
  if (!total) return t('board.empty.none')
  return onHold ? t('board.topic.doneHeld', { done, total, onHold }) : t('board.topic.done', { done, total })
}
