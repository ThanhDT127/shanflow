// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent, TaskEndStatus, WorkflowAgentProgress } from '@shared/protocol'
import type { AgyWorkflowAgent, AgyWorkflowAgents } from '../local/workflow-agents'
import { AGY_WORKFLOW_TOOL, agentRows, workflowScriptOf, type AgyWorkflowScript } from '../workflows'
import type { AcpPayload } from './acp-step'
import { failureOf } from './tool-map'

export const WORKFLOW_POLL_MS = 2000
const AGENT_CALL = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}):/
const HEARTBEAT_MS = 30_000

export interface WorkflowsHost {
  readonly sessionId: string
  readonly agents: AgyWorkflowAgents | undefined
  readonly pollMs: number
  agyId(): string
  emit(e: AgentEvent): void
}

interface Open {
  callId: string
  itemId: string
  script: AgyWorkflowScript
  scriptText: unknown
  startedAt: number | undefined
  sig: string
  sentAt: number
  inline: boolean
  streamed: Map<string, AgyWorkflowAgent>
}

const END: Record<'done' | 'stopped' | 'canceled', TaskEndStatus> = { done: 'completed', stopped: 'stopped', canceled: 'failed' }

const inputOf = (acp: AcpPayload): Record<string, unknown> => (typeof acp.rawInput === 'object' && acp.rawInput !== null ? (acp.rawInput as Record<string, unknown>) : {})

export class AcpWorkflows {
  private readonly open = new Map<string, Open>()
  private readonly ended = new Set<string>()
  private readonly agentCalls = new Set<string>()
  private timer: ReturnType<typeof setInterval> | undefined

  public constructor(private readonly h: WorkflowsHost) {}

  public call(acp: AcpPayload, itemId: string | undefined): void {
    if (acp.name !== AGY_WORKFLOW_TOOL || !itemId || this.ended.has(acp.toolCallId)) return
    const input = inputOf(acp)
    let w = this.open.get(acp.toolCallId)
    if (!w) {
      w = { callId: acp.toolCallId, itemId, script: workflowScriptOf(input), scriptText: input.Script, startedAt: undefined, sig: '[]', sentAt: 0, inline: false, streamed: new Map() }
      this.open.set(w.callId, w)
      this.plan(w)
    } else if (input.Script !== w.scriptText) {
      w.script = workflowScriptOf(input)
      w.scriptText = input.Script
      this.plan(w)
    }
    if (acp.status === 'failed') this.settle(w, 'failed', failureOf(acp))
    else if (acp.status === 'completed' && w.inline) this.settle(w, 'completed')
    else if (acp.status !== 'pending' && w.startedAt === undefined) this.begin(w)
  }

  public agentCall(toolCallId: string): boolean {
    const agyId = AGENT_CALL.exec(toolCallId)?.[1]
    const w = agyId === undefined ? undefined : [...this.open.values()].at(-1)
    if (!agyId || !w) return false
    const now = Date.now()
    const agent = w.streamed.get(agyId) ?? { agyId, role: '', preview: '', running: true, killed: false, createdAt: now, modifiedAt: now, stepIndex: -1, toolCalls: 0 }
    if (!this.agentCalls.has(toolCallId)) agent.toolCalls++
    this.agentCalls.add(toolCallId)
    agent.modifiedAt = now
    w.streamed.set(agyId, agent)
    w.inline = true
    if (w.startedAt === undefined) this.begin(w)
    return true
  }

  public close(how: 'done' | 'stopped' | 'canceled'): void {
    for (const w of [...this.open.values()]) this.settle(w, END[how])
  }

  public has(taskId: string): boolean {
    return [...this.open.values()].some((w) => w.itemId === taskId && w.startedAt !== undefined)
  }

  private begin(w: Open): void {
    const now = Date.now()
    w.startedAt = now
    w.sentAt = now
    const { description } = w.script
    this.h.emit({ type: 'task.started', sessionId: this.h.sessionId, taskId: w.itemId, toolUseId: w.itemId, description, taskType: 'local_workflow', stopsTurn: true, workflowName: description, startedAt: now })
    this.poll(w)
    if (this.open.has(w.callId)) this.timer ??= setInterval(() => this.tick(), this.h.pollMs)
  }

  private plan(w: Open): void {
    const { description, phases, declared, script } = w.script
    this.h.emit({ type: 'workflow.plan', sessionId: this.h.sessionId, toolUseId: w.itemId, name: description, description, phases, declared, ...(script !== undefined ? { script } : {}) })
  }

  private tick(): void {
    for (const w of [...this.open.values()]) if (w.startedAt !== undefined) this.poll(w)
  }

  private poll(w: Open): void {
    const agents = this.agents(w)
    const rows = agentRows(agents, w.script)
    this.progress(w, rows)
    const step = agents[0]?.stepIndex
    if (step === undefined || rows.some((r) => r.state === 'running')) return
    const end = this.h.agents?.finished(this.h.agyId(), step)
    if (end) this.settle(w, end)
  }

  private settle(w: Open, status: TaskEndStatus, summary = ''): void {
    this.open.delete(w.callId)
    this.ended.add(w.callId)
    if (!this.open.size) this.stopTimer()
    if (w.startedAt === undefined) return
    const rows = agentRows(this.agents(w), w.script, status)
    this.progress(w, rows)
    const { sessionId } = this.h
    this.h.emit({ type: 'task.notification', sessionId, taskId: w.itemId, toolUseId: w.itemId, status, outputFile: '', summary, usage: this.usage(w, rows) })
  }

  private progress(w: Open, rows: WorkflowAgentProgress[]): void {
    const sig = JSON.stringify(rows)
    const now = Date.now()
    if (sig === w.sig && now - w.sentAt < HEARTBEAT_MS) return
    w.sig = sig
    w.sentAt = now
    const { sessionId } = this.h
    const { description } = w.script
    this.h.emit({ type: 'task.progress', sessionId, taskId: w.itemId, toolUseId: w.itemId, description, usage: this.usage(w, rows), workflowAgents: rows })
  }

  private usage(w: Open, rows: WorkflowAgentProgress[]): { totalTokens: number; toolUses: number; durationMs: number } {
    return { totalTokens: 0, toolUses: rows.reduce((n, r) => n + (r.toolCalls ?? 0), 0), durationMs: Date.now() - (w.startedAt ?? Date.now()) }
  }

  private agents(w: Open): AgyWorkflowAgent[] {
    const listed = this.h.agents?.of(this.h.agyId(), w.callId) ?? []
    return listed.length ? listed : [...w.streamed.values()]
  }

  private stopTimer(): void {
    if (this.timer) clearInterval(this.timer)
    this.timer = undefined
  }
}
