// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent, TaskEndStatus } from '@shared/protocol'
import type { ProcessRow } from '../../platform/process-table'
import type { ProcessTree } from './process-tree'
import { killPid, sleep, STOP_TIMINGS, type KillPid } from './stop'

const POLL_MS = 2_000

export interface BackgroundCommand {
  taskId: string
  command: string
  description: string
  startedAt: number
  sessionId: string
  emit(e: AgentEvent): void
}

export interface BackgroundCommandsDeps {
  tree: Pick<ProcessTree, 'descendants'>
  kill?: KillPid | undefined
  termGraceMs?: number | undefined
  pollMs?: number | undefined
  onDrained?: (() => void) | undefined
}

export class AgyBackgroundCommands {
  private readonly rows = new Map<string, BackgroundCommand>()
  private timer: ReturnType<typeof setInterval> | undefined
  public constructor(private readonly d: BackgroundCommandsDeps) {}

  public get size(): number {
    return this.rows.size
  }

  public lines(): string[] {
    return [...this.rows.values()].map((r) => r.command)
  }

  public keep(c: BackgroundCommand): void {
    if (this.rows.has(c.taskId)) return
    this.rows.set(c.taskId, c)
    const { sessionId, taskId, description, command, startedAt } = c
    c.emit({ type: 'task.started', sessionId, taskId, toolUseId: taskId, description, command, taskType: 'local_bash', startedAt })
    c.emit({ type: 'task.updated', sessionId, taskId, patch: { isBackgrounded: true } })
    this.timer ??= setInterval(() => void this.poll(), this.d.pollMs ?? POLL_MS)
    this.timer.unref?.()
  }

  public finish(taskId: string, status: TaskEndStatus, summary = ''): void {
    const row = this.rows.get(taskId)
    if (row) this.end(row, status, summary)
  }

  public stop(taskId: string): boolean {
    const row = this.rows.get(taskId)
    if (!row) return false
    this.end(row, 'stopped')
    void this.killAll(row.command)
    return true
  }

  public close(): void {
    for (const row of [...this.rows.values()]) this.end(row, 'stopped')
  }

  private async killAll(line: string): Promise<void> {
    const kill = this.d.kill ?? killPid
    const pids = matching(await this.d.tree.descendants().catch(() => []), line)
    if (!pids.length) return
    for (const pid of pids) kill(pid, 'SIGTERM')
    await sleep(this.d.termGraceMs ?? STOP_TIMINGS.termGraceMs)
    for (const pid of pids) kill(pid, 'SIGKILL')
  }

  private async poll(): Promise<void> {
    const rows = await this.d.tree.descendants().catch(() => undefined)
    if (!rows) return
    for (const row of [...this.rows.values()]) {
      if (!matching(rows, row.command).length) this.end(row, 'completed')
    }
  }

  private end(row: BackgroundCommand, status: TaskEndStatus, summary = ''): void {
    if (!this.rows.delete(row.taskId)) return
    row.emit({ type: 'task.notification', sessionId: row.sessionId, taskId: row.taskId, toolUseId: row.taskId, status, summary, outputFile: '' })
    if (this.rows.size) return
    clearInterval(this.timer)
    this.timer = undefined
    this.d.onDrained?.()
  }
}

export function matching(rows: readonly ProcessRow[], line: string): number[] {
  const pids = new Set<number>()
  for (const row of rows) if (pids.has(row.ppid) || row.command.includes(line)) pids.add(row.pid)
  return [...pids]
}
