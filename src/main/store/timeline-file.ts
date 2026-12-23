// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { closeSync, openSync, readFileSync, readSync, statSync } from 'fs'
import type { TimelinePointRecord, TimelinePointSummary } from './timeline-store'

const NEWLINE = 0x0a

export interface StoredPoint {
  point: TimelinePointSummary
  offset: number
  length: number
}

export function summarize(record: TimelinePointRecord): TimelinePointSummary {
  return { ...record, files: record.files.map(({ hunks: _hunks, ...file }) => file) }
}

export function readStoredPoints(path: string, cap: number, keep: number): StoredPoint[] {
  const size = statSync(path).size
  const base = size > cap ? size - keep : 0
  const buf = base ? readRange(path, base, size - base) : readFileSync(path)
  const out: StoredPoint[] = []
  for (let start = base ? buf.indexOf(NEWLINE) + 1 || buf.length : 0; start < buf.length; ) {
    const nl = buf.indexOf(NEWLINE, start)
    const end = nl < 0 ? buf.length : nl
    const stored = parseLine(buf, start, end)
    if (stored) out.push({ ...stored, offset: base + stored.offset })
    start = end + 1
  }
  return out
}

function parseLine(buf: Buffer, start: number, end: number): StoredPoint | undefined {
  const line = buf.toString('utf8', start, end)
  if (!line.trim()) return undefined
  try {
    return { point: summarize(JSON.parse(line) as TimelinePointRecord), offset: start, length: end - start }
  } catch {
    return undefined
  }
}

export function readRange(path: string, offset: number, length: number): Buffer {
  const buf = Buffer.alloc(length)
  const fd = openSync(path, 'r')
  try {
    readSync(fd, buf, 0, length, offset)
  } finally {
    closeSync(fd)
  }
  return buf
}
