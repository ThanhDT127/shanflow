// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { TaskEndStatus } from '@shared/protocol'
import { commandAutoAllowed } from '../approvals'
import type { AgyBackgroundCommands } from './background-commands'
import type { LiveHost } from './run-open'
import type { AcpPayload } from './acp-step'
import { exitCodeOf, failureOf } from './tool-map'

interface Command {
  callId: string
  taskId: string
  command: string
  description: string
  wait: number
  timer?: ReturnType<typeof setTimeout>
  background?: boolean
}

export class AcpCommands {
  private readonly open = new Map<string, Command>()
  private readonly earlyApprovals = new Set<string>()

  public constructor(private readonly host: Pick<LiveHost, 'sessionId' | 'emit' | 'mode'> & { background: Pick<AgyBackgroundCommands, 'keep' | 'finish'> }) {}

  public call(acp: AcpPayload, taskId: string): void {
    const { toolCallId: callId } = acp
    const current = this.open.get(callId)
    if (acp.status === 'completed' || acp.status === 'failed') {
      this.earlyApprovals.delete(callId)
      if (current) this.finish(current, outcome(acp), acp)
      return
    }
    if (current) {
      if (acp.status === 'in_progress') this.watch(current)
      return
    }
    const entry = commandOf(acp.rawInput, callId, taskId)
    if (!entry) return
    this.open.set(callId, entry)
    const granted = this.earlyApprovals.delete(callId)
    if (granted || acp.status === 'in_progress' || commandAutoAllowed(this.host.mode())) this.watch(entry)
  }

  public approved(callId: string): void {
    const entry = this.open.get(callId)
    if (entry) this.watch(entry)
    else this.earlyApprovals.add(callId)
  }

  public close(): void {
    for (const entry of this.open.values()) clearTimeout(entry.timer)
    this.open.clear()
  }

  private watch(entry: Command): void {
    if (entry.timer !== undefined) return
    const { sessionId, emit } = this.host
    const { taskId, description, command } = entry
    const startedAt = Date.now()
    entry.timer = setTimeout(() => {
      entry.background = true
      this.host.background.keep({ taskId, command, description, startedAt, sessionId, emit: (e) => emit(e) })
    }, entry.wait)
    entry.timer.unref?.()
  }

  private finish(entry: Command, status: TaskEndStatus, acp?: AcpPayload): void {
    const { taskId } = entry
    clearTimeout(entry.timer)
    this.open.delete(entry.callId)
    if (!entry.background) return
    this.host.background.finish(taskId, status, status === 'failed' && acp ? failureOf(acp) : '')
  }
}

function commandOf(raw: unknown, callId: string, taskId: string): Command | undefined {
  if (!raw || typeof raw !== 'object' || !('CommandLine' in raw) || !('WaitMsBeforeAsync' in raw)) return
  const { CommandLine: command, WaitMsBeforeAsync: wait } = raw
  if (typeof command !== 'string' || typeof wait !== 'number' || !Number.isFinite(wait) || wait < 0 || wait > 2_147_483_647) return
  const summary = 'toolSummary' in raw && typeof raw.toolSummary === 'string' ? raw.toolSummary.trim() : ''
  return { callId, taskId, command, description: summary || command, wait }
}

function outcome(acp: AcpPayload): TaskEndStatus {
  const code = exitCodeOf(acp.rawOutput)
  if (code === -1) return 'stopped'
  return acp.status === 'failed' || code ? 'failed' : 'completed'
}
