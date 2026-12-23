// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Readable, Writable } from 'node:stream'
import { LineReader } from '../../../platform/line-reader'

export interface LineTransport {
  send(line: string): void
  onLine(cb: (line: string) => void): void
  onClose(cb: (err?: Error) => void): void
}

const MAX_LINE = 32 * 1024 * 1024

export function stdioTransport(stdin: Writable, stdout: Readable): LineTransport {
  const closeListeners: Array<(err?: Error) => void> = []
  let closed = false
  const fireClose = (err?: Error): void => {
    if (closed) return
    closed = true
    lines.close()
    for (const cb of closeListeners.splice(0)) cb(err)
  }
  const lines = new LineReader(stdout, MAX_LINE)
  lines.on('oversized', () => fireClose(new Error('sidecar frame longer than 32 MiB')))
  lines.on('close', () => fireClose())
  stdin.on('error', () => undefined)
  return {
    send: (line) => {
      if (!closed && stdin.writable) stdin.write(line + '\n')
    },
    onLine: (cb) => {
      lines.on('line', cb)
    },
    onClose: (cb) => {
      if (closed) cb()
      else closeListeners.push(cb)
    }
  }
}
