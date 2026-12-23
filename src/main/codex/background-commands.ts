// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent, TaskEndStatus, UnstoppedTask } from '@shared/protocol'
import type { CommandLedger, ReapTarget } from './command-ledger'
import { unloadedThreadOf } from './loaded-threads'
import type { ServerNotification } from './server/protocol/ServerNotification'
import type { ThreadItem } from './server/protocol/v2/ThreadItem'

export interface BackgroundSink {
  sessionId: string
  emit(e: AgentEvent): void
}

export interface BackgroundCommandsDeps {
  ledger: Pick<CommandLedger, 'backgroundIn' | 'openIn'>
  sinkOf(threadId: string): BackgroundSink | undefined
  endAlone(target: ReapTarget): Promise<boolean>
  endAll(threadId: string, sessionId: string): Promise<void>
  turnLive(threadId: string): boolean
}

interface Row {
  target: ReapTarget
  sink: BackgroundSink
}

const ENDED_WAIT_MS = 3_000
const ENDED_POLL_MS = 50

export class BackgroundCommands {
  private readonly rows = new Map<string, Row>()

  public constructor(private readonly deps: BackgroundCommandsDeps) {}

  public observe(n: ServerNotification): void {
    if (n.method === 'item/started') return this.promote(n.params.threadId)
    if (n.method === 'item/completed') return this.completed(n.params.threadId, n.params.item)
    const unloaded = unloadedThreadOf(n)
    if (unloaded === undefined) return
    for (const [taskId, row] of this.rows) if (row.target.threadId === unloaded) this.end(taskId, row, 'stopped')
  }

  public stop(sessionId: string, taskId: string, endAll = false): Promise<UnstoppedTask | undefined> | false {
    const row = this.rows.get(taskId)
    return row?.sink.sessionId === sessionId && this.stopRow(taskId, row, endAll)
  }

  public dropThread(threadId: string): void {
    for (const [taskId, row] of this.rows) if (row.target.threadId === threadId) this.rows.delete(taskId)
  }

  public clear(): void {
    for (const [taskId, row] of this.rows) this.end(taskId, row, 'failed')
  }

  private async stopRow(taskId: string, { target, sink }: Row, endAll: boolean): Promise<UnstoppedTask | undefined> {
    const { deps } = this
    const { threadId } = target
    target.stopping = true
    const alone = !endAll && (await deps.endAlone(target))
    if (!alone && this.rows.has(taskId)) {
      const turn = deps.turnLive(threadId)
      const commands = (turn ? deps.ledger.backgroundIn([threadId]) : deps.ledger.openIn([threadId])).length
      if (!endAll && (turn || commands > 1)) {
        target.stopping = false
        return { why: 'ask', commands, turn }
      }
      await deps.endAll(threadId, sink.sessionId)
    }
    for (const until = Date.now() + ENDED_WAIT_MS; this.rows.has(taskId); ) {
      if (Date.now() >= until) return { why: 'running' }
      await new Promise((resolve) => setTimeout(resolve, ENDED_POLL_MS))
    }
    return undefined
  }

  private promote(threadId: string): void {
    const sink = this.deps.sinkOf(threadId)
    if (!sink) return
    for (const t of this.deps.ledger.backgroundIn([threadId])) {
      if (this.rows.has(t.itemId)) continue
      this.rows.set(t.itemId, { target: t, sink })
      const { sessionId } = sink
      const command = t.actions.length ? t.actions.join(' && ') : t.command
      sink.emit({ type: 'task.started', sessionId, taskId: t.itemId, toolUseId: t.itemId, description: command, command, taskType: 'local_bash', startedAt: t.startedAtMs })
      sink.emit({ type: 'task.updated', sessionId, taskId: t.itemId, patch: { isBackgrounded: true } })
    }
  }

  private completed(threadId: string, item: ThreadItem): void {
    const row = this.rows.get(item.id)
    if (row?.target.threadId !== threadId) return
    const ok = item.type === 'commandExecution' && item.status === 'completed'
    this.end(item.id, row, ok ? 'completed' : row.target.stopping ? 'stopped' : 'failed')
  }

  private end(taskId: string, row: Row, status: TaskEndStatus): void {
    this.rows.delete(taskId)
    row.sink.emit({ type: 'task.notification', sessionId: row.sink.sessionId, taskId, toolUseId: taskId, status, summary: '', outputFile: '' })
  }
}
