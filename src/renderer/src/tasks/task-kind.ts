// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SessionTask } from '@shared/protocol'
import { START_WORKFLOW_TOOL } from '@shared/tool-kind'
import { assertNever } from '../components/lib/assertNever'
import { getT } from '../i18n'

export type TaskKind = 'subagent' | 'command' | 'monitor' | 'workflow' | 'remote'

export const isWorkflowTool = (tool: string | undefined): boolean => tool === 'Workflow' || tool === START_WORKFLOW_TOOL

export function taskKind(task?: SessionTask, spawningTool?: string): TaskKind {
  if (spawningTool === 'Monitor') return 'monitor'
  if (isWorkflowTool(spawningTool) || task?.workflowName) return 'workflow'
  if (task?.taskType === undefined) return 'subagent'
  switch (task.taskType) {
    case 'local_workflow':
      return 'workflow'
    case 'local_bash':
      return 'command'
    case 'remote_agent':
      return 'remote'
    case 'local_agent':
      return 'subagent'
    default:
      return assertNever(task.taskType)
  }
}

export function taskKindLabel(kind: TaskKind): string {
  switch (kind) {
    case 'subagent':
      return getT()('files.task.kind.subagent')
    case 'command':
      return getT()('files.task.kind.command')
    case 'monitor':
      return getT()('files.task.kind.monitor')
    case 'workflow':
      return getT()('files.task.kind.workflow')
    case 'remote':
      return getT()('files.task.kind.remote')
    default:
      return assertNever(kind)
  }
}

export function taskDisplayLabel(task: SessionTask, spawningTool?: string): string {
  return task.workflowName ?? taskKindLabel(taskKind(task, spawningTool))
}

export function badgeClass(type?: string): string {
  const t = (type ?? '').toLowerCase()
  if (t.includes('explore') || t.includes('search')) return 'explore'
  if (t.includes('plan') || t.includes('architect')) return 'plan'
  if (t.includes('bash') || t.includes('test') || t.includes('command')) return 'bash'
  return 'general'
}

export function taskBadgeClass(kind: TaskKind, agentType?: string): string {
  return kind === 'command' || kind === 'monitor' ? 'bash' : badgeClass(agentType)
}
