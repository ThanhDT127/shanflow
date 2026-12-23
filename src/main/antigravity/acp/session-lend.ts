// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AcpSession } from './acp-session'
import type { OpenRequest } from './session-open'

export interface Lent {
  session: AcpSession
  release(): void
}

export interface LendingPool {
  current(sessionId: string): AcpSession | undefined
  opened(sessionId: string, signal: AbortSignal): Promise<void>
  lastOpen(sessionId: string): { cid: string; req: OpenRequest } | undefined
  reopenHeld(sessionId: string, cid: string, req: OpenRequest): Promise<AcpSession>
  idle(sessionId: string): void
}

export async function lendSession(pool: LendingPool, sessionId: string, cid: string, signal: AbortSignal): Promise<Lent | undefined> {
  await pool.opened(sessionId, signal)
  const held = await hold(pool, sessionId, cid, signal)
  if (!held) return undefined
  const release = (): void => {
    held.holds--
    if (!held.holds && !held.running && pool.current(sessionId) === held) pool.idle(sessionId)
  }
  if (held.conn.caps.sessionCapabilities?.fork && !held.meta.pendingCarry) return { session: held, release }
  release()
  return undefined
}

async function hold(pool: LendingPool, sessionId: string, cid: string, signal: AbortSignal): Promise<AcpSession | undefined> {
  const s = pool.current(sessionId)
  if (s?.cid === cid && s.process.alive) {
    s.holds++
    clearTimeout(s.timer)
    return s
  }
  const last = pool.lastOpen(sessionId)
  if (last?.cid !== cid || signal.aborted) return undefined
  return pool.reopenHeld(sessionId, cid, { ...last.req, signal }).catch(() => undefined)
}
