// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { sessionEngineOf } from '../context-window'
import type { StoreGet, StoreSet } from './kit'

export type McpInitial =
  | { mode: 'add' | 'catalog' | 'edit'; name?: string }
  | { mode: 'roster'; sessionId?: string; focus?: string }

export function openMcpSettings(set: StoreSet, get: StoreGet, initial: McpInitial | undefined): void {
  const s = get()
  const sid = (initial?.mode === 'roster' ? initial.sessionId : undefined) ?? s.activeId
  const own = s.sessions.find((x) => x.id === sid)?.projectId
  s.openSettings((own ?? s.selectedProjectId) ? 'mcpproj' : 'mcpapp', sessionEngineOf(s, sid), own)
  set({ mcpInitial: initial ?? null })
}
