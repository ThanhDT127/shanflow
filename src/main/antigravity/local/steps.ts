// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AcpStep } from '../acp/acp-step'
import { readDb } from './agy-data'
import { textAt } from './proto'
import { toolStep, type StepShape } from './tool-steps'

const USER_INPUT = 14
const MODEL_RESPONSE = 15
const TOOL_CALL = 132

interface Row {
  step_type: number
  status: number
  step_payload: Uint8Array | null
  error_details: Uint8Array | null
}

const QUERY = 'select step_type, status, step_payload, error_details from steps order by idx'

function shapeOf(r: Row): StepShape | undefined {
  const p = r.step_payload
  if (!p) return undefined
  switch (r.step_type) {
    case USER_INPUT: {
      const text = textAt(p, [19, 2])
      return text ? { type: 'TEXT_RESPONSE', source: 'USER', target: 'UNKNOWN', status: 'DONE', text } : undefined
    }
    case MODEL_RESPONSE: {
      const text = textAt(p, [20, 1])
      const thinking = textAt(p, [20, 3])
      if (!text && !thinking) return undefined
      return { type: 'TEXT_RESPONSE', source: 'MODEL', target: 'TARGET_USER', status: 'DONE', ...(text ? { text } : {}), ...(thinking ? { thinking } : {}) }
    }
    case TOOL_CALL:
      return toolStep(p, r.status, r.error_details)
    default:
      return undefined
  }
}

export function readAgySteps(file: string, cid: string): AcpStep[] | undefined {
  const rows = readDb<Row[] | undefined>(file, (db) => db.prepare(QUERY).all() as unknown as Row[], undefined)
  if (!rows) return undefined
  const out: AcpStep[] = []
  for (const row of rows) {
    const shape = shapeOf(row)
    if (shape) out.push({ id: `${cid}:${out.length}`, trajectoryId: cid, parentTrajectoryId: '', index: out.length, ...shape })
  }
  return out
}
