// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { logger } from '../../platform/logger'
import { newAcpCid } from '../conversation'
import { AcpSession, type AcpSessionInit } from './acp-session'
import { withCapabilities } from './agy-profile'
import { AcpProcess, acpArgv } from './process'
import { applySettings, openAcpSession, takesDirectories, type OpenRequest } from './session-open'
import { PhaseClock } from './phase-clock'
import { lendSession, type Lent } from './session-lend'
import { fingerprintOf, metaOf, sessionEnv, settled, type AcpSessionsDeps } from './sessions-support'
import { killPid, STOP_TIMINGS, sweepSurvivors } from './stop'

const IDLE_MS = 30 * 60_000
const MAX_LIVE = 4
const log = logger('antigravity/acp-sessions')

export type { OpenRequest, SessionSettings } from './session-open'
export { AcpSession, type AcpListener, type AcpSessionInit } from './acp-session'
export { fingerprintOf, sessionEnv, type AcpSessionsDeps } from './sessions-support'

export class AcpSessions {
  private readonly live = new Map<string, AcpSession>()
  private readonly closing = new Set<Promise<void>>()
  private readonly opening = new Map<string, Promise<unknown>>()
  private readonly warming = new Map<string, { dropped?: string }>()
  private readonly fresh = new Map<string, string>()
  private readonly asked = new Map<string, { cid: string; req: OpenRequest }>()
  private readonly quit = new AbortController()

  public constructor(private readonly deps: AcpSessionsDeps) {}

  public current(sessionId: string): AcpSession | undefined {
    return this.live.get(sessionId)
  }

  public get active(): boolean {
    return this.live.size > 0 || this.closing.size > 0 || this.opening.size > 0
  }

  public async open(sessionId: string, cid: string, req: OpenRequest): Promise<AcpSession> {
    const pending = this.opening.get(sessionId)
    if (pending) {
      await settled(pending, req.signal)
      req.signal?.throwIfAborted()
      req.mark?.('pre-warm joined')
    }
    this.remember(sessionId, cid, req)
    const fingerprint = fingerprintOf(req, this.deps.mcpConfigStamp?.())
    const current = this.live.get(sessionId)
    if (current?.cid === cid && current.fingerprint === fingerprint && current.process.alive) {
      await applySettings(current.conn, current.acpSessionId, current.modes, req)
      if (!this.deps.record.has(cid)) current.saveMeta({})
      this.running(sessionId)
      req.mark?.('session reused')
      return current
    }
    return this.track(sessionId, this.reopen(sessionId, cid, req, fingerprint))
  }

  public warm(sessionId: string, cid: string, request: () => Promise<OpenRequest>): void {
    const cur = this.live.get(sessionId)
    const known = this.deps.record.has(cid) || this.fresh.get(sessionId) === cid
    if (this.quit.signal.aborted || this.opening.has(sessionId) || !known || (cur && (cur.cid === cid || cur.running || cur.shared))) return
    const clock = new PhaseClock('pre-warm', log)
    const ticket: { dropped?: string } = {}
    this.warming.set(sessionId, ticket)
    const opened = request().then(async (req) => {
      this.quit.signal.throwIfAborted()
      this.remember(sessionId, cid, req)
      return this.reopen(sessionId, cid, { ...req, mark: (p) => clock.mark(p) }, fingerprintOf(req, this.deps.mcpConfigStamp?.()))
    })
    void this.track(
      sessionId,
      opened
        .then(
          () => {
            if (ticket.dropped) return void this.close(sessionId, ticket.dropped)
            this.idle(sessionId)
            clock.report(sessionId)
          },
          (err: unknown) => log.info(`[${sessionId.slice(0, 8)}] pre-warm failed: ${err instanceof Error ? err.message : String(err)}`)
        )
        .finally(() => this.warming.delete(sessionId))
    )
  }

  public warmNew(sessionId: string, request: () => Promise<OpenRequest>): void {
    const cid = this.fresh.get(sessionId) ?? newAcpCid()
    this.fresh.set(sessionId, cid)
    this.warm(sessionId, cid, request)
  }

  public claimNew(sessionId: string): string | undefined {
    const cid = this.fresh.get(sessionId)
    this.fresh.delete(sessionId)
    return cid
  }

  public lend(sessionId: string, cid: string, signal: AbortSignal): Promise<Lent | undefined> {
    return lendSession(this, sessionId, cid, signal)
  }

  public opened(sessionId: string, signal: AbortSignal): Promise<void> {
    return settled(this.opening.get(sessionId) ?? Promise.resolve(), signal)
  }

  public lastOpen(sessionId: string): { cid: string; req: OpenRequest } | undefined {
    return this.asked.get(sessionId)
  }

  public running(sessionId: string): void {
    const s = this.live.get(sessionId)
    if (!s) return
    clearTimeout(s.timer)
    s.running = true
    s.usedAt = Date.now()
  }

  public idle(sessionId: string): void {
    const s = this.live.get(sessionId)
    if (!s) return
    s.running = false
    s.usedAt = Date.now()
    clearTimeout(s.timer)
    if (s.shared || s.holds || s.background.size) return
    s.timer = setTimeout(() => void this.close(sessionId, 'idle'), this.deps.idleMs ?? IDLE_MS)
    s.timer.unref?.()
  }

  public share(sessionId: string): void {
    const s = this.live.get(sessionId)
    if (!s) return
    s.shared = true
    clearTimeout(s.timer)
  }

  public forget(sessionId: string): AcpSession | undefined {
    const s = this.live.get(sessionId)
    if (!s) return undefined
    clearTimeout(s.timer)
    s.detach()
    this.live.delete(sessionId)
    this.deps.cache.closed(s.cid)
    this.deps.closed?.(sessionId)
    return s
  }

  public drop(sessionId: string, why = 'dropped'): Promise<void> {
    const w = this.warming.get(sessionId)
    if (w) w.dropped = why
    this.fresh.delete(sessionId)
    this.asked.delete(sessionId)
    return this.close(sessionId, why)
  }

  public dropIdle(why: string): void {
    for (const w of this.warming.values()) w.dropped = why
    for (const [id, s] of this.live) if (!s.running) void this.close(id, why)
  }

  public async dispose(): Promise<void> {
    this.quit.abort()
    await Promise.allSettled([...this.opening.values()])
    for (const id of [...this.live.keys()]) void this.close(id, 'dispose')
    await Promise.all([...this.closing])
  }

  private close(sessionId: string, why: string): Promise<void> {
    const s = this.forget(sessionId)
    return s ? this.closeLater(this.shutdown(s, why)) : Promise.resolve()
  }

  private closeLater(p: Promise<void>): Promise<void> {
    const closing = p.finally(() => this.closing.delete(closing))
    this.closing.add(closing)
    return closing
  }

  private track<T>(sessionId: string, p: Promise<T>): Promise<T> {
    const held: Promise<T> = p.finally(() => {
      if (this.opening.get(sessionId) === held) this.opening.delete(sessionId)
    })
    this.opening.set(sessionId, held)
    return held
  }

  private async reopen(sessionId: string, cid: string, req: OpenRequest, fingerprint: string): Promise<AcpSession> {
    if (this.live.has(sessionId)) await this.close(sessionId, 'reopen')
    this.makeRoom()
    return this.start(sessionId, cid, req, fingerprint)
  }

  public reopenHeld(sessionId: string, cid: string, req: OpenRequest): Promise<AcpSession> {
    return this.track(
      sessionId,
      this.reopen(sessionId, cid, req, fingerprintOf(req, this.deps.mcpConfigStamp?.())).then((s) => {
        s.holds++
        s.running = false
        s.usedAt = Date.now()
        return s
      })
    )
  }

  private remember(sessionId: string, cid: string, req: OpenRequest): void {
    this.asked.set(sessionId, { cid, req: { ...req, signal: undefined, mark: undefined } })
  }

  private async shutdown(s: AcpSession, why: string): Promise<void> {
    try {
      await sweepSurvivors(s, this.deps.timings ?? STOP_TIMINGS, this.deps.kill ?? killPid)
      await s.process.stop()
    } catch (err) {
      log.warn(`close (${why}) failed: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  private makeRoom(): void {
    const idle = [...this.live.entries()].filter(([, s]) => !s.running && !s.shared && !s.holds && !s.background.size).sort((a, b) => a[1].usedAt - b[1].usedAt)
    const over = this.live.size - (this.deps.maxLive ?? MAX_LIVE) + 1
    for (const [id] of idle.slice(0, Math.max(0, over))) void this.close(id, 'lru')
  }

  private async start(sessionId: string, cid: string, asked: OpenRequest, fingerprint: string): Promise<AcpSession> {
    const req = { ...asked, signal: asked.signal ? AbortSignal.any([asked.signal, this.quit.signal]) : this.quit.signal }
    this.deps.adopt?.(cid)
    const conv = this.deps.record.load(cid)
    let proc = await this.spawn(sessionId, req, [])
    const profile = withCapabilities(this.deps.profile, proc.conn.caps)
    if (req.dirs.length && !takesDirectories(proc.conn)) {
      await proc.stop()
      proc = await this.spawn(sessionId, req, req.dirs)
    }
    req.mark?.('agy up')
    try {
      const opened = await openAcpSession(proc.conn, profile, conv.meta, req)
      req.mark?.('session open')
      if (opened.tier) this.deps.tier?.(opened.tier)
      return this.register(sessionId, { cid, process: proc, profile, fingerprint, steps: conv.steps, record: this.deps.record, ...opened, meta: metaOf(conv, opened.acpSessionId, req), mcpSettled: this.deps.mcpSettled?.(proc, sessionId) })
    } catch (err) {
      void this.closeLater(proc.stop())
      throw err
    }
  }

  private register(sessionId: string, init: AcpSessionInit): AcpSession {
    const session: AcpSession = new AcpSession({ ...init, kill: this.deps.kill, termGraceMs: this.deps.timings?.termGraceMs, drained: () => this.live.get(sessionId) === session && !session.running && this.idle(sessionId) })
    const { conn } = session
    conn.onUpdate((id, update) => session.dispatch(id, update))
    conn.onRequest(session.request)
    conn.onClose((why) => {
      session.lost(why)
      if (this.live.get(sessionId) === session) this.forget(sessionId)
    })
    this.live.set(sessionId, session)
    if (this.fresh.get(sessionId) !== init.cid && !this.warming.get(sessionId)?.dropped) session.saveMeta({})
    return session
  }

  private async spawn(sessionId: string, req: OpenRequest, argvDirs: string[]): Promise<AcpProcess> {
    const argv = acpArgv(argvDirs)
    const { table, clientInfo, ladder } = this.deps
    const proc = await AcpProcess.open(this.deps.spawn, { argv, env: sessionEnv(this.deps.env, req), cwd: req.cwd }, { table, clientInfo, label: sessionId.slice(0, 8), ...(ladder ? { ladder } : {}), ...(req.signal ? { signal: req.signal } : {}) })
    proc.conn.onUpdate((id, update) => {
      const s = this.live.get(sessionId)
      if (s?.process !== proc || id === s.acpSessionId) this.deps.observe?.(sessionId, update)
    })
    return proc
  }
}
