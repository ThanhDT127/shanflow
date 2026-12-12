// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEngine, SessionTask } from '@shared/protocol'
import { engineByName } from '@shared/engines'
import { CROSS_AGENT_TOOL } from '@shared/tool-kind'

export function agentEngine(task: Pick<SessionTask, 'engine'> | undefined, tool?: string, type?: string): AgentEngine | undefined {
  return task?.engine ?? (tool === CROSS_AGENT_TOOL && type ? engineByName(type) : undefined)
}
