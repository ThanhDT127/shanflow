// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent, TaskEndStatus } from '@shared/protocol'
import { logger } from '../platform/logger'
import type { CommandLedger, ReapTarget } from './command-ledger'
import { unloadedThreadOf } from './loaded-threads'
import type { ServerNotification } from './server/protocol/ServerNotification'
import type { ThreadItem } from './server/protocol/v2/ThreadItem'

const log = logger('codex/background-commands')

export interface BackgroundSink {
  sessionId: string
  emit(e: AgentEvent): void
}

export interface BackgroundCommandsDeps {
  ledger: Pick<CommandLedger, 'backgroundIn' | 'openIn'>
  sinkOf(threadId: string): BackgroundSink | undefined
  reap(target: ReapTarget): Promise<void>
}

interface Row {
  threadId: string
  sink: BackgroundSink
  stopping: boolean
}

export class BackgroundCommands {
  private readonly rows = new Map<string, Row>()

  public constructor(private readonly deps: BackgroundCommandsDeps) {}

  public observe(n: ServerNotification): void {
    if (n.method === 'item/started') return this.promote(n.params.threadId)
    if (n.method === 'item/completed') return this.completed(n.params.threadId, n.params.item)
    const unloaded = unloadedThreadOf(n)
    if (unloaded === undefined) return
    for (const [taskId, row] of this.rows) if (row.threadId === unloaded) this.end(taskId, row, 'stopped')
  }

  public stop(sessionId: string, taskId: string): boolean {
    const row = this.rows.get(taskId)
    if (row?.sink.sessionId !== sessionId) return false
    const target = this.deps.ledger.openIn([row.threadId]).find((t) => t.itemId === taskId)
    if (!target) return true
    row.stopping = true
    void this.deps.reap(target).catch((err: unknown) => log.warn(`stop ${taskId}: ${err instanceof Error ? err.message : String(err)}`))
    return true
  }

  public dropThread(threadId: string): void {
    for (const [taskId, row] of this.rows) if (row.threadId === threadId) this.rows.delete(taskId)
  }

  public clear(): void {
    for (const [taskId, row] of this.rows) this.end(taskId, row, 'failed')
  }

  private promote(threadId: string): void {
    const sink = this.deps.sinkOf(threadId)
    if (!sink) return
    for (const t of this.deps.ledger.backgroundIn([threadId])) {
      if (this.rows.has(t.itemId)) continue
      this.rows.set(t.itemId, { threadId, sink, stopping: false })
      const { sessionId } = sink
      const command = t.actions.length ? t.actions.join(' && ') : t.command
      sink.emit({ type: 'task.started', sessionId, taskId: t.itemId, toolUseId: t.itemId, description: command, command, taskType: 'local_bash', startedAt: t.startedAtMs })
      sink.emit({ type: 'task.updated', sessionId, taskId: t.itemId, patch: { isBackgrounded: true } })
    }
  }

  private completed(threadId: string, item: ThreadItem): void {
    const row = this.rows.get(item.id)
    if (row?.threadId !== threadId) return
    const ok = item.type === 'commandExecution' && item.status === 'completed'
    this.end(item.id, row, ok ? 'completed' : row.stopping ? 'stopped' : 'failed')
  }

  private end(taskId: string, row: Row, status: TaskEndStatus): void {
    this.rows.delete(taskId)
    row.sink.emit({ type: 'task.notification', sessionId: row.sink.sessionId, taskId, toolUseId: taskId, status, summary: '', outputFile: '' })
  }
}
