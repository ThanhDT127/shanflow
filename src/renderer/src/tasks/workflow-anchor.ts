// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SessionTask, WorkflowPlan } from '@shared/protocol'
import type { ThreadItem } from '../store/thread-types'
import { assertNever } from '../components/lib/assertNever'
import { formatDuration, formatStopwatch } from '../components/lib/format'
import { isTaskLive, taskEndState, taskIdleMs, taskOutcome, taskStalled } from './task-status'
import { phaseReading, phaseSpineFills, type PhaseFill } from './workflow-progress'
import { getT } from '../i18n'

export function workflowLaunchError(item: ThreadItem | undefined): string | undefined {
  if (item?.role !== 'action' || item.card.status !== 'error') return undefined
  const reason = item.output.replace(/<\/?tool_use_error>/g, '').trim().split('\n')[0]
  return reason || getT()('files.workflow.launchFailed')
}

export function workflowDisplayName(
  plan: WorkflowPlan | undefined,
  task: SessionTask | undefined
): string {
  return plan?.name ?? task?.workflowName ?? getT()('files.workflow.nameFallback')
}

export type WfTone = 'run' | 'neutral' | 'done' | 'bad' | 'need'
export interface WfChip {
  glyph: string
  text: string
  tone: WfTone
}

function wfDuration(task: SessionTask): string | undefined {
  return task.endTime !== undefined && task.startedAt !== undefined
    ? formatDuration(task.endTime - task.startedAt)
    : formatDuration(task.usage?.durationMs)
}

const failedChip = (dur?: string): WfChip => ({ glyph: '✕', text: chipText('failed', dur), tone: 'bad' })

function chipText(state: 'done' | 'failed' | 'stopped' | 'running', dur: string | undefined): string {
  return dur ? getT()('files.workflow.chip.timed', { state, dur }) : getT()('files.workflow.chip.state', { state })
}

export function deriveWorkflowChip(task: SessionTask | undefined, now: number): WfChip | undefined {
  if (!task || task.status === 'pending') return undefined
  return workflowChip(task, now)
}

function workflowChip(task: SessionTask, now: number): WfChip {
  const dur = wfDuration(task)
  const outcome = taskOutcome(task)
  switch (outcome) {
    case 'running':
      return runningChip(task, now)
    case 'paused':
      return { glyph: '❙❙', text: getT()('files.workflow.chip.paused'), tone: 'neutral' }
    case 'completed':
      return { glyph: '✓', text: chipText('done', dur), tone: 'done' }
    case 'failed':
      return failedChip(dur)
    case 'stopped':
      return { glyph: '■', text: chipText('stopped', dur), tone: 'neutral' }
    default:
      return assertNever(outcome)
  }
}

function runningChip(task: SessionTask, now: number): WfChip {
  if (taskStalled(task, now)) {
    const mins = Math.floor((taskIdleMs(task, now) ?? 0) / 60_000)
    return { glyph: '○', text: getT()('files.workflow.chip.stalled', { mins: String(mins) }), tone: 'neutral' }
  }
  const elapsed = task.startedAt !== undefined ? formatStopwatch(now - task.startedAt) : undefined
  return { glyph: '◇', text: chipText('running', elapsed), tone: 'run' }
}

export type WfAnchorState = 'run' | 'done' | 'failed' | 'stopped' | 'asks' | 'spawning'

export interface WfAnchorView {
  name: string
  state: WfAnchorState
  chip: WfChip | undefined
  fills: PhaseFill[]
  tail: string
  tailSynth: boolean
  agentName?: string | undefined
}

function anchorStateOf(task: SessionTask): WfAnchorState {
  const end = taskEndState(task)
  return end === 'live' ? 'run' : end
}

function spawnShape(plan: WorkflowPlan | undefined, n: number): string {
  if (!plan) return ''
  if (!plan.declared) return getT()('files.workflow.spawn.undeclared')
  return n > 0 ? getT()('files.workflow.spawn.phases', { n: String(n) }) : getT()('files.workflow.spawn.runtime')
}

function anchorTail(
  state: WfAnchorState,
  task: SessionTask,
  reading: string | undefined,
  n: number
): { tail: string; tailSynth: boolean } {
  if (task.summary) {
    const tail = state === 'run' && reading ? `${reading} · ${task.summary}` : task.summary
    return { tail, tailSynth: false }
  }
  switch (state) {
    case 'failed':
      return { tail: getT()('files.workflow.tail.failed'), tailSynth: true }
    case 'stopped':
      return { tail: reading ? getT()('files.workflow.tail.stoppedAt', { reading }) : getT()('files.workflow.tail.stopped'), tailSynth: true }
    case 'done':
      return { tail: n > 0 ? getT()('files.workflow.tail.donePhases', { n: String(n) }) : getT()('files.workflow.tail.done'), tailSynth: true }
    default:
      return { tail: reading ?? getT()('files.workflow.tail.running'), tailSynth: true }
  }
}

export function workflowAnchorView(
  task: SessionTask | undefined,
  plan: WorkflowPlan | undefined,
  now: number,
  { gate, launchError }: { gate?: { agentName?: string | undefined } | undefined; launchError?: string | undefined }
): WfAnchorView {
  const name = workflowDisplayName(plan, task)
  const phases = plan?.phases ?? []
  const n = phases.length
  const fills = phaseSpineFills(task, phases)
  const spawning: WfAnchorView = { name, state: 'spawning', chip: undefined, fills, tail: spawnShape(plan, n), tailSynth: true }
  if (!task)
    return launchError === undefined
      ? spawning
      : { name, state: 'failed', chip: failedChip(), fills, tail: launchError, tailSynth: false }
  if (isTaskLive(task) && gate)
    return {
      name,
      state: 'asks',
      chip: { glyph: '◉', text: getT()('files.workflow.chip.waiting'), tone: 'need' },
      fills,
      tail: '',
      tailSynth: false,
      agentName: gate.agentName
    }
  if (task.status === 'pending') return spawning
  const state = anchorStateOf(task)
  const reading = n > 0 ? phaseReading(task, phases) : undefined
  return { name, state, chip: workflowChip(task, now), fills, ...anchorTail(state, task, reading, n) }
}
