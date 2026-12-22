// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardItem } from '@shared/protocol'
import { useStore } from '../../store'
import { sessionStatus } from '../../store/session-status'
import type { State } from '../../store/types'
import { boardResolver, type BoardRefResolver } from './board-ref'

type BoardRefState = Pick<State, 'statuses' | 'presenceLit' | 'runMeta' | 'runPhase'>

export function boardHolderLive(s: BoardRefState, item: BoardItem): boolean {
  return item.holder?.kind === 'session' && sessionStatus(s, item.holder.sessionId) === 'running'
}

export function projectBoard(s: Pick<State, 'boards'>, projectId: string | undefined): Board | undefined {
  return projectId ? s.boards[projectId] : undefined
}

export function composerBoardResolver(): BoardRefResolver {
  const s = useStore.getState()
  const projectId = s.sessions.find((x) => x.id === s.activeId)?.projectId
  return boardResolver(projectBoard(s, projectId), (item) => boardHolderLive(s, item))
}

export function openBoardAtItem(itemNumber: number): void {
  useStore.getState().showBoardItem(itemNumber)
}
