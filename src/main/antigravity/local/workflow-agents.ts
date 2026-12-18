// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { TaskEndStatus } from '@shared/protocol'
import { changeStamp, conversationFile, readDb, summariesFile } from './agy-data'
import { timeAt } from './proto'
import { agyTime, workflowLinkOf } from './summaries'
import { agyStepEnd } from './tool-steps'

export interface AgyWorkflowAgent {
  agyId: string
  role: string
  preview: string
  running: boolean
  killed: boolean
  createdAt: number
  modifiedAt: number
  stepIndex: number
  toolCalls: number
}

interface Row {
  conversation_id: string
  preview: string
  status: string
  killed: number | null
  last_modified_time: string
  raw_summary: Uint8Array | null
}

const QUERY = `select conversation_id, preview, status, killed, last_modified_time, raw_summary from conversation_summaries
  where nesting_depth = 0 and instr(raw_summary, ?) > 0`
const STEP_STATUS = 'select status from steps where idx = ?'
const TOOL_CALLS = 'select count(*) as n from steps where step_type = 132'
const RUNNING = 'CASCADE_RUN_STATUS_RUNNING'

type Listed = Omit<AgyWorkflowAgent, 'toolCalls'>

function agentOf(r: Row, parentAgyId: string, callId: string): Listed | undefined {
  const link = workflowLinkOf(r.raw_summary)
  if (link?.parentAgyId !== parentAgyId || link.toolCallId !== callId) return undefined
  const raw = r.raw_summary ?? undefined
  return {
    agyId: r.conversation_id,
    role: link.role,
    preview: r.preview,
    running: r.status === RUNNING,
    killed: !!r.killed,
    createdAt: timeAt(raw, [7]),
    modifiedAt: agyTime(r.last_modified_time),
    stepIndex: link.stepIndex
  }
}

export class AgyWorkflowAgents {
  private listed: { stamp: string; key: string; list: Listed[] } | undefined
  private readonly counted = new Map<string, { stamp: string; n: number }>()

  public constructor(private readonly dataDir: () => string) {}

  public of(parentAgyId: string, callId: string): AgyWorkflowAgent[] {
    return this.list(parentAgyId, callId).map((a) => ({ ...a, toolCalls: this.toolCalls(a.agyId) }))
  }

  public finished(parentAgyId: string, stepIndex: number): TaskEndStatus | undefined {
    const row = readDb(conversationFile(this.dataDir(), parentAgyId), (db) => db.prepare(STEP_STATUS).get(stepIndex) as { status: number } | undefined, undefined)
    return row ? agyStepEnd(row.status) : undefined
  }

  private list(parentAgyId: string, callId: string): Listed[] {
    const file = summariesFile(this.dataDir())
    const stamp = changeStamp(file)
    const key = `${parentAgyId}/${callId}`
    if (this.listed?.stamp === stamp && this.listed.key === key) return this.listed.list
    const rows = readDb(file, (db) => db.prepare(QUERY).all(Buffer.from(callId)) as unknown as Row[], [])
    const list = rows.flatMap((r) => agentOf(r, parentAgyId, callId) ?? []).sort((a, b) => a.createdAt - b.createdAt || a.agyId.localeCompare(b.agyId))
    this.listed = { stamp, key, list }
    return list
  }

  private toolCalls(agyId: string): number {
    const file = conversationFile(this.dataDir(), agyId)
    const stamp = changeStamp(file)
    const last = this.counted.get(agyId)
    if (last?.stamp === stamp) return last.n
    const n = readDb(file, (db) => (db.prepare(TOOL_CALLS).get() as { n: number } | undefined)?.n ?? 0, 0)
    this.counted.set(agyId, { stamp, n })
    return n
  }
}
