// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PermissionMode, ScheduleDraft, ScheduledTask, ScheduleWhen } from '@shared/protocol'
import { nextFire, REPEAT_LIFETIME_MS, validateWhen } from '@shared/schedule-time'
import type { ScheduleLauncher } from '../ports'
import { ScheduleError, type SavePlan, type SaveSource } from './schedule-types'

export interface PlanContext {
  launcher: ScheduleLauncher
  now: number
  newId: () => string
  before?: ScheduledTask | undefined
}

const EMPTY_PROMPT = 'The prompt is empty.'
const NO_NAME = 'A task needs a name.'
const LOOP_PROMPT = "The prompt can't be a /loop: a schedule repeats already."
const SESSION_GONE = 'That session is gone.'
const PROJECT_GONE = 'That project is gone.'
const REPEAT_IN_BYPASS = 'Only the user can set up a repeat here (/loop).'
const SESSION_MADE = 'That schedule has made its session since you opened it. Open it again to edit it.'
const ENDS_FIRST = "A schedule in a session ends after 7 days, and this one wouldn't run before then."

const LOOP_COMMAND = /^\s*\/loop(\s|$)/

export function planSave(draft: ScheduleDraft, source: SaveSource, ctx: PlanContext): SavePlan {
  const rescheduled = !ctx.before || !sameWhen(ctx.before.when, draft.when)
  const problem = problemOf(draft) ?? (rescheduled ? validateWhen(draft.when, ctx.now) : null)
  if (problem) throw new ScheduleError(problem, 'invalid')
  const common = commonFields(draft, source, ctx, rescheduled)
  if (draft.target.kind === 'new-session') return newSessionPlan(common, draft, source, ctx)
  if (draft.target.kind === 'kept-session' && ctx.before?.target.kind === 'session') throw new ScheduleError(SESSION_MADE, 'invalid')
  const plan =
    draft.target.kind === 'kept-session'
      ? keptSessionPlan(common, draft, source, ctx)
      : { task: repeatTask(common, draft.target.sessionId, source, ctx), before: ctx.before, bypassDropped: false }
  if (rescheduled && source !== 'loop' && !runsBeforeEnd(plan.task)) throw new ScheduleError(ENDS_FIRST, 'invalid')
  return plan
}

function keptSessionPlan(common: ScheduledTask, draft: ScheduleDraft, source: SaveSource, ctx: PlanContext): SavePlan {
  const plan = newSessionPlan(common, draft, source, ctx)
  return { ...plan, task: { ...plan.task, expiresAt: ctx.before?.expiresAt ?? ctx.now + REPEAT_LIFETIME_MS } }
}

function problemOf(draft: ScheduleDraft): string | null {
  if (!draft.prompt.trim()) return EMPTY_PROMPT
  if (LOOP_COMMAND.test(draft.prompt)) return LOOP_PROMPT
  return draft.target.kind !== 'session' && !draft.name.trim() ? NO_NAME : null
}

function commonFields(draft: ScheduleDraft, source: SaveSource, ctx: PlanContext, rescheduled: boolean): ScheduledTask {
  const { before, now } = ctx
  const spentOnce = before?.when.kind === 'once' && before.lastScheduledFor !== undefined
  return {
    id: before?.id ?? ctx.newId(),
    projectId: draft.projectId,
    name: draft.name.trim(),
    prompt: draft.prompt,
    when: draft.when,
    target: draft.target,
    enabled: (rescheduled && spentOnce) || (before?.enabled ?? true),
    lastEditedBy: source === 'agent' ? 'agent' : 'user',
    createdAt: before?.createdAt ?? now,
    enabledAt: rescheduled || !before ? now : before.enabledAt,
    lastScheduledFor: before?.lastScheduledFor,
    notifiedWhy: before?.notifiedWhy,
    runs: before?.runs ?? []
  }
}

function repeatTask(common: ScheduledTask, sessionId: string, source: SaveSource, ctx: PlanContext): ScheduledTask {
  const session = ctx.launcher.repeatSession(sessionId)
  if (!session) throw new ScheduleError(SESSION_GONE, 'not-found')
  if (source === 'agent' && session.permissionMode === 'bypass')
    throw new ScheduleError(REPEAT_IN_BYPASS, 'bypass-session')
  return { ...common, projectId: session.projectId, name: '', expiresAt: ctx.before?.expiresAt ?? ctx.now + REPEAT_LIFETIME_MS }
}

function runsBeforeEnd(task: ScheduledTask): boolean {
  const first = nextFire(task.when, task.enabledAt, task.enabledAt)
  return first !== null && task.expiresAt !== undefined && first < task.expiresAt
}

function newSessionPlan(common: ScheduledTask, draft: ScheduleDraft, source: SaveSource, ctx: PlanContext): SavePlan {
  const { before } = ctx
  const defaults = ctx.launcher.projectDefaults(draft.projectId, draft.engine ?? before?.engine)
  if (!defaults) throw new ScheduleError(PROJECT_GONE, 'not-found')
  const wanted = draft.permissionMode ?? before?.permissionMode ?? defaults.permissionMode
  const bypassDropped = source === 'agent' && wanted === 'bypass'
  const task: ScheduledTask = {
    ...common,
    engine: draft.engine ?? before?.engine ?? defaults.engine,
    model: draft.model ?? before?.model ?? defaults.model,
    effort: draft.effort ?? before?.effort ?? defaults.effort,
    permissionMode: bypassDropped ? agentFallbackMode(defaults.permissionMode) : wanted
  }
  return { task, before, bypassDropped }
}

const agentFallbackMode = (projectMode: PermissionMode): PermissionMode =>
  projectMode === 'bypass' ? 'acceptEdits' : projectMode

const sameWhen = (a: ScheduleWhen, b: ScheduleWhen): boolean => JSON.stringify(a) === JSON.stringify(b)
