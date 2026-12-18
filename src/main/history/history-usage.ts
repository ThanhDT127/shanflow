// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { existsSync } from 'fs'
import type { UsageSnapshot } from '@shared/protocol'
import { extractText } from '../tool-format'
import { pruneDeadBranches, readTrailing, readTranscriptAsync, restoredSpend, transcriptFrames } from '../transcript'
import { loadRewindRoots } from '../transcript/rewind-sidecar'
import { collectSteps, runYielding, yieldToEventLoop } from '../transcript/stream'
import type { FrameUsage, TranscriptFrame } from './transcript-frame'
import { transcriptPath } from './transcript-read'

const USAGE_TAIL_BYTES = 256 * 1024

export async function latestUsage(projectPath: string, agentSessionId: string): Promise<UsageSnapshot | null> {
  const file = transcriptPath(projectPath, agentSessionId)
  if (!existsSync(file)) return null
  try {
    const deadRoots = loadRewindRoots(agentSessionId)
    const fromTail = deadRoots.length ? null : await tailUsage(file, agentSessionId)
    if (fromTail) return fromTail
    const raw = await readTranscriptAsync(file)
    await yieldToEventLoop()
    const usage = usageOf(pruneDeadBranches(await runYielding(collectSteps(transcriptFrames(raw))), deadRoots))
    return usage && { ...usage, ...restoredSpend(raw, agentSessionId) }
  } catch {
    return null
  }
}

async function tailUsage(file: string, agentSessionId: string): Promise<UsageSnapshot | null> {
  const tail = readTrailing(file, USAGE_TAIL_BYTES)
  const usage = parseLatestUsage(tail.raw)
  if (!usage) return null
  const spend =
    restoredSpend(tail.raw, agentSessionId) ??
    (tail.truncatedBytes ? restoredSpend(await readTranscriptAsync(file), agentSessionId) : undefined)
  return { ...usage, ...spend }
}

export function parseLatestUsage(raw: string, deadRoots: string[] = []): UsageSnapshot | null {
  const frames = transcriptFrames(raw)
  return usageOf(deadRoots.length ? pruneDeadBranches([...frames], deadRoots) : frames)
}

function usageOf(frames: Iterable<TranscriptFrame>): UsageSnapshot | null {
  let usage: FrameUsage | undefined
  let usageIdx = -1
  let boundaryIdx = -1
  let summaryAfterBoundary = ''
  let i = 0
  for (const obj of frames) {
    i++
    const u = obj.message?.usage
    if (obj.type === 'assistant' && u && typeof u.input_tokens === 'number') {
      usage = u
      usageIdx = i
    }
    if (obj.type === 'system' && obj.subtype === 'compact_boundary') {
      boundaryIdx = i
      summaryAfterBoundary = ''
    }
    if (obj.isCompactSummary) summaryAfterBoundary = extractText(obj.message?.content)
  }

  if (boundaryIdx > usageIdx) {
    if (!summaryAfterBoundary) return null
    return { contextTokens: Math.round(summaryAfterBoundary.length / 4) }
  }

  if (!usage) return null

  const contextTokens =
    (usage.input_tokens ?? 0) +
    (usage.cache_read_input_tokens ?? 0) +
    (usage.cache_creation_input_tokens ?? 0)
  return { contextTokens }
}
