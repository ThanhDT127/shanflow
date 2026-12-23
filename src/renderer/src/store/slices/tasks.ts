// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PlanStep, TaskEndStatus, TaskOutputTail, TaskStatus, UnstoppedTask } from '@shared/protocol'
import type { SessionTask, State, WorkflowPlan } from '../types'
import { foldTaskEvent, foldWorkflowPlan, markTaskStopped, userTurnCount } from '../../tasks/task-fold'
import { isTaskLive } from '../../tasks/task-status'
import { nextId, turnPlanIndex } from '../helpers'
import { endPlans, planWaitsOnTask } from '../thread-reconcile'
import { turnRunning } from '../session-status'
import { trace } from '../../components/lib/trace'
import type { EventHandlers, Slice, StoreSet } from './kit'

const wlog = trace('workflow')
const log = trace('tasks')

const api = window.api

export async function readTaskOutput(sessionId: string, taskId: string): Promise<TaskOutputTail | null> {
  try {
    return await api.getTaskOutput(sessionId, taskId)
  } catch {
    return null
  }
}

function stampHandoffWhenLastSettles(
  s: State,
  sid: string,
  taskId: string,
  status: TaskStatus | TaskEndStatus | undefined
): Partial<State> {
  if (status !== 'completed' && status !== 'failed') return s
  const prior = s.tasks[sid]?.[taskId]
  if (!prior?.isBackgrounded || !isTaskLive(prior)) return s
  const othersLive = Object.values(s.tasks[sid] ?? {}).some(
    (t) => t.taskId !== taskId && !!t.isBackgrounded && isTaskLive(t)
  )
  if (othersLive) return s
  const secs = prior.startedAt ? Math.max(0, Math.floor((Date.now() - prior.startedAt) / 1000)) : 0
  return { bgHandoffs: { ...s.bgHandoffs, [sid]: { at: Date.now(), secs } } }
}

function endHeldPlan(s: State, sid: string): Partial<State> {
  const items = s.threads[sid]
  if (!items || planWaitsOnTask(items, s, sid)) return s
  const working = turnRunning(s, sid) && !s.runPhase[sid]?.turnDone
  const ended = endPlans(items, working && turnPlanIndex(items) >= 0)
  return ended === items ? s : { threads: { ...s.threads, [sid]: ended } }
}

type FoldEvent = Parameters<typeof foldTaskEvent>[1]

function foldInto(set: StoreSet, e: FoldEvent, turnOrdinal = 0): void {
  set((s) => ({ tasks: { ...s.tasks, [e.sessionId]: foldTaskEvent(s.tasks[e.sessionId], e, turnOrdinal, Date.now()) } }))
}

export interface TasksSlice {
  tasks: Record<string, Record<string, SessionTask>>
  plans: Record<string, PlanStep[]>
  workflowPlans: Record<string, Record<string, WorkflowPlan>>
  bgHandoffs: Record<string, { at: number; secs: number }>
  planShut: Record<string, string>

  clearPlans(sessionId: string): void
  setPlanShut(sessionId: string, planId: string | undefined): void
  stopTask(sessionId: string, taskId: string, endAll?: boolean): Promise<UnstoppedTask | undefined>
}

export const createTasksSlice: Slice<TasksSlice> = (set, get) => ({
  tasks: {},
  plans: {},
  workflowPlans: {},
  bgHandoffs: {},
  planShut: {},

  setPlanShut: (sessionId, planId) =>
    set((s) => {
      const { [sessionId]: _was, ...planShut } = s.planShut
      return { planShut: planId === undefined ? planShut : { ...planShut, [sessionId]: planId } }
    }),

  clearPlans: (sessionId) =>
    set((s) => {
      const { [sessionId]: _p, ...plans } = s.plans
      const { [sessionId]: _w, ...workflowPlans } = s.workflowPlans
      return { plans, workflowPlans }
    }),

  stopTask: async (sid, ...args) => {
    const [taskId] = args
    log('stopTask', { sid, taskId })
    const left = await api.stopTask(sid, ...args).catch((err: unknown) => {
      log.warn('stopTask failed', { sid, taskId, err: String(err) })
      return undefined
    })
    if (left) return left
    set((s) => {
      const stopped = markTaskStopped(s.tasks[sid], taskId, Date.now())
      if (!stopped) return s
      const tasks = { ...s.tasks, [sid]: stopped }
      return { tasks, ...endHeldPlan({ ...s, tasks }, sid) }
    })
    return undefined
  }
})

export const tasksEvents: EventHandlers<
  | 'task.started'
  | 'task.updated'
  | 'task.progress'
  | 'task.notification'
  | 'workflow.plan'
  | 'plan.updated'
> = {
  'task.started': (set, get, e) => {
    const turnOrdinal = userTurnCount(get().threads[e.sessionId])
    wlog('task.started', {
      taskId: e.taskId,
      taskType: e.taskType,
      subagentType: e.subagentType,
      workflowName: e.workflowName,
      toolUseId: e.toolUseId,
      skipTranscript: e.skipTranscript,
      desc: e.description?.slice(0, 80)
    })
    foldInto(set, e, turnOrdinal)
  },

  'task.updated': (set, _get, e) => {
    set((s) => stampHandoffWhenLastSettles(s, e.sessionId, e.taskId, e.patch.status))
    foldInto(set, e)
    set((s) => endHeldPlan(s, e.sessionId))
  },

  'task.progress': (set, _get, e) => {
    wlog('task.progress', {
      taskId: e.taskId,
      subagentType: e.subagentType,
      lastTool: e.lastToolName,
      tokens: e.usage?.totalTokens,
      summary: e.summary?.slice(0, 80),
      agents: e.workflowAgents?.map((a) => `${a.phaseTitle}/${a.label}:${a.state}`)
    })
    foldInto(set, e)
  },

  'task.notification': (set, _get, e) => {
    wlog('task.notification', { taskId: e.taskId, status: e.status, tokens: e.usage?.totalTokens })
    set((s) => stampHandoffWhenLastSettles(s, e.sessionId, e.taskId, e.status))
    foldInto(set, e)
    set((s) => endHeldPlan(s, e.sessionId))
  },

  'workflow.plan': (set, _get, e) => {
    const sid = e.sessionId
    wlog('workflow.plan', {
      toolUseId: e.toolUseId,
      name: e.name,
      declared: e.declared,
      phases: e.phases
    })
    set((s) => ({ workflowPlans: { ...s.workflowPlans, [sid]: foldWorkflowPlan(s.workflowPlans[sid], e) } }))
  },

  'plan.updated': (set, _get, e) => {
    const sid = e.sessionId
    set((s) => {
      const prev = s.threads[sid] ?? []
      const i = turnPlanIndex(prev)
      const items = [...(i < 0 && !planWaitsOnTask(prev, s, sid) ? endPlans(prev, false) : prev)]
      const cur = items[i]
      if (cur?.role === 'plan') items[i] = { ...cur, steps: e.steps }
      else items.push({ id: nextId(), role: 'plan', steps: e.steps })
      return {
        threads: { ...s.threads, [sid]: items },
        plans: { ...s.plans, [sid]: e.steps }
      }
    })
  }
}
