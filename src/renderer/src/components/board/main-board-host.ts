// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useMemo } from 'react'
import type { ProjectId } from '@shared/protocol'
import { useStore } from '../../store'
import { showProjectChange } from '../../store/project-change'
import { sessionStatus } from '../../store/session-status'
import type { BoardHost, BoardLive } from './board-host'

function mainBoardLive(sessionId: string): BoardLive {
  const status = sessionStatus(useStore.getState(), sessionId)
  if (status === 'running') return 'run'
  return status === 'awaiting-input' || status === 'awaiting-permission' ? 'wait' : 'idle'
}

function mainBoardHost(projectId: ProjectId | null): BoardHost {
  const s = useStore.getState
  return {
    store: useStore,
    projectId,
    board: () => (projectId ? s().boards[projectId] : null),
    live: (_state, sessionId) => mainBoardLive(sessionId),
    history: async (itemId, limit) => (projectId ? s().loadBoardHistory(projectId, itemId, limit) : []),
    openSession: (sessionId) => void s().openSession(sessionId),
    openSettings: () => s().openSettings('boardproj', undefined, projectId ?? undefined),
    openFile: (path) => s().glanceFile(path),
    openChange: (change) => {
      if (projectId) void showProjectChange(s, projectId, change)
    }
  }
}

export function useMainBoardHost(projectId: ProjectId | null): BoardHost {
  return useMemo(() => mainBoardHost(projectId), [projectId])
}
