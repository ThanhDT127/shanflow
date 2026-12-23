// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AcpStep } from './acp-step'
import type { AgyProfile } from './agy-profile'
import type { ModeTable } from './modes'
import type { AcpProcess } from './process'
import type { AcpMeta, AcpRecordStore } from './record'
import { cancelledAnswer, type StrayTurn } from './stray'
import type { AcpCloseReason, AcpReverseHandler } from './wire/connection'
import type { SessionUpdate } from './wire/types'
import { AgyBackgroundCommands } from './background-commands'
import type { KillPid } from './stop'

export interface AcpListener {
  update(update: SessionUpdate): void
  request: AcpReverseHandler
  closed(why: AcpCloseReason): void
}

export type Meta = Omit<AcpMeta, 'k'>

export interface AcpSessionInit {
  cid: string
  process: AcpProcess
  acpSessionId: string
  modes: ModeTable
  profile: AgyProfile
  fingerprint: string
  meta: Meta
  mcpCommands: string[]
  skippedHttp: string[]
  steps: AcpStep[]
  record: AcpRecordStore
  kill?: KillPid | undefined
  termGraceMs?: number | undefined
  drained?: () => void
  mcpSettled?: Promise<void> | undefined
}

export class AcpSession {
  public readonly cid: string
  public readonly process: AcpProcess
  public readonly acpSessionId: string
  public readonly modes: ModeTable
  public readonly profile: AgyProfile
  public readonly fingerprint: string
  public readonly mcpCommands: string[]
  public readonly skippedHttp: string[]
  public running = true
  public usedAt = Date.now()
  public timer: ReturnType<typeof setTimeout> | undefined
  public shared = false
  public holds = 0
  public readonly background: AgyBackgroundCommands
  public stray: StrayTurn | undefined
  public mcpSettled: Promise<void> | undefined
  private listener: AcpListener | undefined
  private readonly forks = new Map<string, AcpListener>()
  private steps: AcpStep[] | undefined
  private saved: Meta

  public constructor(private readonly init: AcpSessionInit) {
    this.cid = init.cid
    this.process = init.process
    this.acpSessionId = init.acpSessionId
    this.modes = init.modes
    this.profile = init.profile
    this.fingerprint = init.fingerprint
    this.mcpCommands = init.mcpCommands
    this.skippedHttp = init.skippedHttp
    this.steps = init.steps
    this.saved = init.meta
    this.mcpSettled = init.mcpSettled?.then(() => void (this.mcpSettled = undefined))
    this.background = new AgyBackgroundCommands({ tree: init.process.tree, kill: init.kill, termGraceMs: init.termGraceMs, onDrained: init.drained })
  }

  public get conn(): AcpProcess['conn'] {
    return this.process.conn
  }

  public get meta(): Readonly<Meta> {
    return this.saved
  }

  public takeSteps(): AcpStep[] | undefined {
    const steps = this.steps
    this.steps = undefined
    return steps
  }

  public attach(listener: AcpListener): () => void {
    this.listener = listener
    this.stray?.flush(listener)
    return () => {
      if (this.listener === listener) this.listener = undefined
    }
  }

  public detach(): void {
    this.listener = undefined
    this.background.close()
  }

  public lend(forkId: string, listener: AcpListener): () => void {
    this.forks.set(forkId, listener)
    return () => void this.forks.delete(forkId)
  }

  public dispatch(sessionId: string, update: SessionUpdate): void {
    const fork = this.forks.get(sessionId)
    if (fork) return fork.update(update)
    if (sessionId !== this.acpSessionId) return
    this.modes.observe(update)
    if (this.listener) this.listener.update(update)
    else this.stray?.update(update)
  }

  public request: AcpReverseHandler = (req, signal) => {
    const fork = req.params.sessionId === undefined ? undefined : this.forks.get(req.params.sessionId)
    if (fork) return fork.request(req, signal)
    if (req.params.sessionId !== undefined && req.params.sessionId !== this.acpSessionId) return Promise.resolve(cancelledAnswer(req))
    if (this.listener) return this.listener.request(req, signal)
    if (this.stray) return this.stray.request(req, signal)
    return Promise.resolve(cancelledAnswer(req))
  }

  public lost(why: AcpCloseReason): void {
    for (const fork of this.forks.values()) fork.closed(why)
    this.listener?.closed(why)
  }

  public saveMeta(patch: Partial<Meta>): void {
    this.saved = { ...this.saved, ...patch }
    this.init.record.meta(this.cid, this.saved)
  }
}
