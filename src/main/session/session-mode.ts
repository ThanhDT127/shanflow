// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PermissionMode } from '@shared/protocol'
import type { AgentRun, Ports } from '../ports'

export function applySessionMode(
  ports: Pick<Ports, 'sessionStore' | 'settings'>,
  liveRun: (id: string) => AgentRun | undefined,
  id: string,
  mode: PermissionMode
): void {
  if (ports.sessionStore.getSession(id)?.readOnly) return
  ports.settings.saveSessionOptions(id, { permissionMode: mode })
  void liveRun(id)?.applyLiveMode?.(mode)
}
