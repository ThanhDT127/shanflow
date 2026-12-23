// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type http from 'node:http'

const ANSWER_HEADERS = /^(content-type|retry-after|request-id|x-should-retry|anthropic-(?!ratelimit-unified).+)$/

export const CONNECT_TIMEOUT_MS = 10_000

export function giveUpConnecting(req: http.ClientRequest): void {
  const timer = setTimeout(() => req.destroy(new Error('no connection in time')), CONNECT_TIMEOUT_MS)
  const connected = (): void => clearTimeout(timer)
  req.on('close', connected)
  req.on('socket', (socket) => void (socket.connecting ? socket.once('connect', connected) : connected()))
}

const RETRY_FOR_MS = 30_000
const LONGEST_RETRY_GAP_MS = 60_000

export class Outage {
  private since: number | undefined
  private last = 0

  public over(): void {
    this.since = undefined
  }

  public seen(res: http.ServerResponse): { lasting: boolean } | undefined {
    if (res.closed) return undefined
    const now = Date.now()
    if (now - this.last > LONGEST_RETRY_GAP_MS) this.over()
    this.last = now
    this.since ??= now
    const lasting = now - this.since > RETRY_FOR_MS
    if (lasting) this.over()
    return { lasting }
  }
}

export function bearerOf(req: http.IncomingMessage): string {
  const auth = req.headers['authorization']
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) return auth.slice(7)
  const apiKey = req.headers['x-api-key']
  return typeof apiKey === 'string' ? apiKey : ''
}

export function answerHeaders(from: http.IncomingMessage): http.OutgoingHttpHeaders {
  return Object.fromEntries(Object.entries(from.headers).filter(([name]) => ANSWER_HEADERS.test(name)))
}

export function buffered(stream: http.IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = []
    stream.on('data', (c: Buffer) => chunks.push(c))
    stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    stream.on('error', () => resolve(''))
  })
}
