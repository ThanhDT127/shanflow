// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { connect } from 'node:net'

const ANSWER_TIMEOUT_MS = 3_000

export function loopbackPortOpen(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect(port, '127.0.0.1')
    const answer = (open: boolean): void => {
      socket.destroy()
      resolve(open)
    }
    socket.setTimeout(ANSWER_TIMEOUT_MS, () => answer(true))
    socket.once('connect', () => answer(true))
    socket.once('error', (e: NodeJS.ErrnoException) => answer(e.code !== 'ECONNREFUSED'))
  })
}
