// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent, TaskStatus } from '@shared/protocol'

type TaskStarted = Extract<AgentEvent, { type: 'task.started' }>
type WorkflowPlanEvent = Extract<AgentEvent, { type: 'workflow.plan' }>

const SETTLED: ReadonlySet<TaskStatus> = new Set(['completed', 'failed', 'stopped'])

export class LiveTaskLedger {
  private readonly starts = new Map<string, TaskStarted>()
  private readonly background = new Set<string>()
  private readonly plans = new Map<string, WorkflowPlanEvent>()

  public constructor(private readonly now: () => number = Date.now) {}

  public observe(e: AgentEvent): void {
    switch (e.type) {
      case 'workflow.plan':
        this.plans.set(e.toolUseId, e)
        return
      case 'task.started':
        this.starts.set(key(e.sessionId, e.taskId), { ...e, startedAt: e.startedAt ?? this.now() })
        return
      case 'task.updated':
        if (e.patch.isBackgrounded !== undefined) {
          const id = key(e.sessionId, e.taskId)
          if (e.patch.isBackgrounded) this.background.add(id)
          else this.background.delete(id)
        }
        if (e.patch.status !== undefined && SETTLED.has(e.patch.status)) this.forget(e.sessionId, e.taskId)
        return
      case 'task.notification':
        this.forget(e.sessionId, e.taskId)
        return
      case 'status':
        if (e.status !== 'running') this.dropUnstarted(e.sessionId)
        return
    }
  }

  public snapshot(): AgentEvent[] {
    return [...this.starts.values()].flatMap((start) => {
      const plan = start.toolUseId === undefined ? undefined : this.plans.get(start.toolUseId)
      const events: AgentEvent[] = plan ? [plan, start] : [start]
      const { sessionId, taskId } = start
      if (this.background.has(key(sessionId, taskId))) events.push({ type: 'task.updated', sessionId, taskId, patch: { isBackgrounded: true } })
      return events
    })
  }

  private dropUnstarted(sessionId: string): void {
    for (const id of this.background) if (id.startsWith(key(sessionId, '')) && !this.starts.has(id)) this.background.delete(id)
  }

  private forget(sessionId: string, taskId: string): void {
    const k = key(sessionId, taskId)
    const toolUseId = this.starts.get(k)?.toolUseId
    if (toolUseId !== undefined) this.plans.delete(toolUseId)
    this.background.delete(k)
    this.starts.delete(k)
  }
}

const key = (sessionId: string, taskId: string): string => `${sessionId}:${taskId}`
