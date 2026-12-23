// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SessionTask } from '@shared/protocol'
import { taskKind } from './task-kind'
import { isTaskInterruptible, isTaskLive } from './task-status'

export function workflowRunningAt(at: number | undefined, workflows: readonly SessionTask[]): SessionTask | undefined {
  if (at === undefined) return undefined
  let owner: SessionTask | undefined
  let ownerStart = -Infinity
  for (const w of workflows) {
    if (w.startedAt === undefined || w.startedAt > at) continue
    const end = w.endTime ?? (isTaskLive(w) ? undefined : w.updatedAt)
    if (end !== undefined && end < at) continue
    if (w.startedAt > ownerStart) {
      owner = w
      ownerStart = w.startedAt
    }
  }
  return owner
}

function ownerOf(t: SessionTask, tasks: readonly SessionTask[]): SessionTask | undefined {
  if (t.parentToolUseId !== undefined) return tasks.find((o) => o.toolUseId === t.parentToolUseId)
  return t.ownedBySubagent ? workflowRunningAt(t.startedAt, tasks.filter((w) => taskKind(w) === 'workflow')) : undefined
}

function backgroundRoot(t: SessionTask, tasks: readonly SessionTask[]): SessionTask | undefined {
  if (t.isBackgrounded) return t
  const others = tasks.filter((o) => o !== t)
  const owner = ownerOf(t, others)
  return owner && backgroundRoot(owner, others)
}

export function outlivesTurn(t: SessionTask, tasks: readonly SessionTask[]): boolean {
  const root = backgroundRoot(t, tasks)
  return !!root && !root.movedBySteer
}

export function backgroundWork(tasks: Record<string, SessionTask> | undefined): SessionTask[] {
  const all = Object.values(tasks ?? {})
  return all.filter((t) => isTaskInterruptible(t) && backgroundRoot(t, all))
}
