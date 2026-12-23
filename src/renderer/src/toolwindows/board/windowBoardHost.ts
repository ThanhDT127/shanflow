// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ProjectId } from '@shared/protocol'
import type { BoardHost } from '../../components/board/board-host'
import { useBoardWindow } from './boardWindowState'

const api = window.api

export function windowBoardHost(projectId: ProjectId | null): BoardHost {
  return {
    store: useBoardWindow,
    projectId,
    board: () => useBoardWindow.getState().board,
    live: () => 'idle',
    history: async (itemId, limit) => (projectId ? api.boardHistory(projectId, itemId, limit) : []),
    openSession: (sessionId) => void api.toMainWindow({ kind: 'open-session', sessionId }).catch(() => {}),
    openSettings: () => {
      if (projectId) void api.toMainWindow({ kind: 'open-settings', projectId, section: 'boardproj' }).catch(() => {})
    },
    openFile: (path) => void api.openFileViewer({ path }).catch(() => {}),
    openChange: (change) => {
      if (projectId) void api.toMainWindow({ kind: 'project-change', projectId, change }).catch(() => {})
    }
  }
}
