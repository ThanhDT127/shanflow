// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { appendFileSync } from 'fs'
import { join } from 'path'
import { turnTimingRecord, type TurnTiming, type TurnTags } from '../../stats/turn-timing'
import { logger } from '../../platform/logger'
import { withoutResultText } from '../../platform/result-text'

const tlog = logger('agent/turn')

let userDataDir: string | null = null
function userData(): string {
  if (userDataDir) return userDataDir
  const { app } = require('electron') as typeof import('electron')
  return (userDataDir = app.getPath('userData'))
}

const TURN_TIMING_LOG = 'turn-timing.jsonl'
export function recordTurnTiming(timing: TurnTiming, tags: TurnTags): void {
  try {
    const file = join(userData(), TURN_TIMING_LOG)
    appendFileSync(file, JSON.stringify(turnTimingRecord(timing, tags)) + '\n')
  } catch {}
}

const TURN_ERROR_LOG = 'turn-errors.jsonl'
export function recordTurnError(raw: { sessionId: string; message: string; stderr: string }, idle = false): void {
  const rec = { ...raw, message: withoutResultText(raw.message) }
  const line = `[${rec.sessionId.slice(0, 8)}] agent process error: ${rec.message}`
  const stderr = rec.stderr ? [`\n--- CLI stderr tail ---\n${rec.stderr}`] : []
  if (idle) tlog.info(`[${rec.sessionId.slice(0, 8)}] agent process ended with no turn waiting`, line, ...stderr)
  else tlog.error(line, ...stderr)
  try {
    const file = join(userData(), TURN_ERROR_LOG)
    appendFileSync(file, JSON.stringify({ at: new Date().toISOString(), ...rec }) + '\n')
  } catch {}
}
