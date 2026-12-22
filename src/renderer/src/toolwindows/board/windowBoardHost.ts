// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ProjectId } from '@shared/protocol'
import type { BoardHost } from '../../components/board/board-host'
import { resolveViewerPath } from '../../components/lib/viewerPath'
import { useBoardWindow } from './boardWindowState'

const api = window.api
const inProject = (path: string): string => resolveViewerPath(useBoardWindow.getState().projectPath || undefined, path)

export function windowBoardHost(projectId: ProjectId | null): BoardHost {
  return {
    store: useBoardWindow,
    projectId,
    live: () => 'idle',
    history: async (itemId, limit) => (projectId ? api.boardHistory(projectId, itemId, limit) : []),
    openSession: (sessionId) => void api.toMainWindow({ kind: 'open-session', sessionId }).catch(() => {}),
    openSettings: () => {
      if (projectId) void api.toMainWindow({ kind: 'open-settings', projectId, section: 'boardproj' }).catch(() => {})
    },
    openFile: (path) => void api.openFileViewer({ path: inProject(path) }).catch(() => {}),
    showFolder: (path) => void api.showInFinder(inProject(path)).catch(() => {})
  }
}
