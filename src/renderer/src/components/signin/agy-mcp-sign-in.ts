// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { EngineScope } from '@shared/protocol'
import { useStore } from '../../store'
import type { OpenTerminalFailure } from '../../store/slices/terminal'

export async function signInInAgy(scope: EngineScope): Promise<OpenTerminalFailure | null> {
  const res = await window.api.openAgyMcpTerminal(scope).catch(() => null)
  if (!res) return 'spawn-failed'
  if ('unavailable' in res) return res.reason
  const s = useStore.getState()
  const projectId = typeof scope === 'string' ? s.sessions.find((x) => x.id === scope)?.projectId : scope.projectId
  if (projectId) await s.loadTerminals(projectId)
  s.closeSettings()
  useStore.getState().enterTerminal(res.terminalId)
  return null
}
