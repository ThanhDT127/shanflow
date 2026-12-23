// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent, BoardTarget, ToolScope } from '@shared/protocol'
import type { ToolWindowFocus } from '../ports'
import type { ToolWindowRegistry } from './tool-windows'

export type BoardWindowRegistry = Pick<ToolWindowRegistry, 'pushTo' | 'raise'>

const projectScope = (projectId: string): ToolScope => ({ kind: 'project', projectId, sessionId: '' })

export function pushToBoardWindow(registry: BoardWindowRegistry, e: AgentEvent): void {
  if (e.type === 'board.changed') registry.pushTo('board', projectScope(e.projectId), { tool: 'board', kind: 'changed', change: e.change })
}

export function openBoardInWindow(registry: BoardWindowRegistry, projectId: string, target: BoardTarget | undefined, focus: ToolWindowFocus = 'quiet'): boolean {
  const scope = projectScope(projectId)
  if (!registry.raise('board', scope, focus)) return false
  if (target) registry.pushTo('board', scope, { tool: 'board', kind: 'open', ...target })
  return true
}
