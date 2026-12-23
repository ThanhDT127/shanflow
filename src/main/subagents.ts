// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { app } from 'electron'
import { join } from 'path'
import { closeSync, existsSync, mkdirSync, openSync, readSync, rmSync, statSync, type Stats } from 'fs'
import { appendFile, readdir, stat } from 'fs/promises'
import type { HistoryItem, SubAgentMeta } from '@shared/protocol'
import { MAX_READ_BYTES, readTrailing } from './transcript'
import { atomicWriteSync } from './platform/atomic-write'
import { SubAgentSidecarParser } from './history/subagent-transcripts'

let dirReady = false

function dir(): string {
  const d = join(app.getPath('userData'), 'subagents')
  if (!dirReady) {
    if (!existsSync(d)) mkdirSync(d, { recursive: true })
    dirReady = true
  }
  return d
}

const pathCache = new Map<string, string>()

function file(agentSessionId: string): string {
  const cached = pathCache.get(agentSessionId)
  if (cached) return cached
  const safe = agentSessionId.replace(/[^a-zA-Z0-9_-]/g, '-')
  const p = join(dir(), `${safe}.jsonl`)
  pathCache.set(agentSessionId, p)
  return p
}

const writeChains = new Map<string, Promise<void>>()

function chain(f: string, task: () => Promise<void> | void): Promise<void> {
  const next = (writeChains.get(f) ?? Promise.resolve())
    .catch(() => {})
    .then(task)
    .catch(() => {
    })
  writeChains.set(f, next)
  void next.then(() => {
    if (writeChains.get(f) === next) writeChains.delete(f)
  })
  return next
}

export function recordSubAgentMessage(agentSessionId: string, raw: unknown): void {
  if (!agentSessionId) return
  const stamped = { ...(raw as Record<string, unknown>), _capturedAt: Date.now() }
  const line = JSON.stringify(stamped) + '\n'
  const f = file(agentSessionId)
  void chain(f, () => appendFile(f, line, 'utf8'))
}

const TRIM_AT = 2 * MAX_READ_BYTES

function trimIfLarge(f: string, size: number): Promise<void> | undefined {
  if (size <= TRIM_AT) return undefined
  return chain(f, () => atomicWriteSync(f, readTrailing(f, MAX_READ_BYTES).raw))
}

export async function trimSubAgentSidecars(): Promise<void> {
  const d = dir()
  for (const name of await readdir(d)) {
    if (!name.endsWith('.jsonl')) continue
    const f = join(d, name)
    const st = await stat(f).catch(() => undefined)
    if (st) await trimIfLarge(f, st.size)
  }
}

interface CachedSidecar {
  meta: Record<string, SubAgentMeta>
  end: number
  ino: number
  parser: SubAgentSidecarParser
}

const MAX_CACHED = 4
const cache = new Map<string, CachedSidecar>()

function readLines(f: string, from: number, to: number): { text: string; end: number } {
  const start = Math.max(from, to - MAX_READ_BYTES)
  const buf = Buffer.allocUnsafe(to - start)
  const fd = openSync(f, 'r')
  let got: Buffer
  try {
    got = buf.subarray(0, readSync(fd, buf, 0, buf.length, start))
  } finally {
    closeSync(fd)
  }
  const last = got.lastIndexOf(0x0a) + 1
  const first = start > from ? got.indexOf(0x0a) + 1 : 0
  return { text: got.toString('utf8', first, last), end: start + last }
}

function refreshed(f: string, st: Stats, entry: CachedSidecar | undefined): CachedSidecar {
  if (entry && entry.ino === st.ino && st.size >= entry.end && st.size - entry.end <= MAX_READ_BYTES) {
    if (st.size === entry.end) return entry
    void trimIfLarge(f, st.size)
    const { text, end } = readLines(f, entry.end, st.size)
    return end > entry.end ? { meta: entry.parser.append(text), end, ino: st.ino, parser: entry.parser } : entry
  }
  void trimIfLarge(f, st.size)
  const parser = entry?.parser ?? new SubAgentSidecarParser()
  const { text, end } = readLines(f, 0, st.size)
  return { meta: parser.parse(text), end, ino: st.ino, parser }
}

function readSidecar(agentSessionId: string): CachedSidecar | undefined {
  if (!agentSessionId) return undefined
  const f = file(agentSessionId)
  try {
    const st = statSync(f, { throwIfNoEntry: false })
    if (!st) return undefined
    const entry = refreshed(f, st, cache.get(f))
    cache.delete(f)
    cache.set(f, entry)
    for (const k of cache.keys()) {
      if (cache.size <= MAX_CACHED) break
      cache.delete(k)
    }
    return entry
  } catch {
    return undefined
  }
}

export function getSubAgentRuns(agentSessionId: string): Record<string, HistoryItem[]> {
  return readSidecar(agentSessionId)?.parser.runs() ?? {}
}

export function getSubAgentMeta(agentSessionId: string): Record<string, SubAgentMeta> {
  return readSidecar(agentSessionId)?.meta ?? {}
}

export function deleteSubAgentRuns(agentSessionId: string): void {
  if (!agentSessionId) return
  const f = file(agentSessionId)
  try {
    rmSync(f, { force: true })
  } catch {
  }
  cache.delete(f)
  pathCache.delete(agentSessionId)
  writeChains.delete(f)
}
