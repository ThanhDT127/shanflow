// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AcpStep } from '../acp/acp-step'
import { changeStamp, conversationFile, readDb, summariesFile } from './agy-data'
import { textAt } from './proto'
import { readAgySteps } from './steps'

const CALL = 'select step_payload from steps where step_type = 132 and instr(step_payload, ?) > 0'
const STATUS = 'select status from conversation_summaries where conversation_id = ?'
const RUNNING = 'CASCADE_RUN_STATUS_RUNNING'
const STARTED = /"conversationId":\s*"([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})"/

export const startedAgent = (answer: string): string | undefined => STARTED.exec(answer)?.[1]

export class AgySubAgents {
  private readonly read = new Map<string, { stamp: string; steps: AcpStep[] }>()

  public constructor(private readonly dataDir: () => string) {}

  public answerTo(parentAgyId: string, callId: string): string | undefined {
    const row = readDb(conversationFile(this.dataDir(), parentAgyId), (db) => db.prepare(CALL).get(Buffer.from(callId)) as { step_payload: Uint8Array } | undefined, undefined)
    const answer = textAt(row?.step_payload, [140, 2, 1])
    return startedAgent(answer) ? answer : undefined
  }

  public running(agentId: string): boolean {
    const row = readDb(summariesFile(this.dataDir()), (db) => db.prepare(STATUS).get(agentId) as { status: string } | undefined, undefined)
    return row?.status === RUNNING
  }

  public steps(agentId: string): AcpStep[] | undefined {
    const file = conversationFile(this.dataDir(), agentId)
    const stamp = changeStamp(file)
    const last = this.read.get(agentId)
    if (last?.stamp === stamp) return last.steps
    const steps = readAgySteps(file, agentId)
    if (steps) this.read.set(agentId, { stamp, steps })
    return steps
  }

  public forget(agentId: string): void {
    this.read.delete(agentId)
  }
}
