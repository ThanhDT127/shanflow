// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { type FileContent, sessionRoot } from '@shared/protocol'
import { readFileForViewer, resolveWithin } from '../file-viewer/file-viewer'
import type { SessionManager } from '../session/session-manager'

export const reviewFileReader =
  (manager: Pick<SessionManager, 'listSessions'>) =>
  async (sessionId: string, relPath: string): Promise<FileContent> => {
    const session = manager.listSessions().find((s) => s.id === sessionId)
    const abs = session && resolveWithin(sessionRoot(session), relPath)
    return abs ? readFileForViewer(abs) : { kind: 'missing', path: relPath }
  }
