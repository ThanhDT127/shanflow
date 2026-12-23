// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent } from '@shared/protocol'
import { logger } from '../platform/logger'
import type { CommandLedger, ReapTarget } from './command-ledger'
import type { CommandReaper, ProcessScan } from './command-reaper'
import { TERMINAL_WAIT_MS } from './run-hosts'
import type { RpcConnection } from './server/rpc'
import type { CodexServerHandle } from './server/supervisor'
import type { ChildTurn } from './turn-frames'
import { interruptedCards } from './card-settlement'

export type StopMode = 'stop' | 'kill'

export interface StopHost {
  readonly sessionId: string
  readonly turnId: string
  readonly ledger: CommandLedger
  readonly reaper: CommandReaper
  latchStop(): void
  emit(e: AgentEvent): void
  codexTurnId(): Promise<string | undefined>
  threadId(): string | undefined
  childTurns(): ChildTurn[]
  runThreads(): string[]
  openCards(): string[]
  unsettledCards(): string[]
  keepPartial(): void
  server(): CodexServerHandle | undefined
  markUnloaded(threadId: string): void
  terminal(): Promise<void>
  completions(itemIds: string[], timeoutMs: number): Promise<string[]>
  lateStarts(known: ReadonlySet<string>, timeoutMs: number): Promise<void>
  afterSettle(): void
  childTurnsEnded(threads: string[], timeoutMs: number): Promise<void>
}

const LATE_COMPLETION_MS = 1_000
const LATE_START_MS = 1_000
const LATE_START_LOOKBACK_MS = 3_000

const log = logger('codex/stop')

const errorText = (err: unknown): string => (err instanceof Error ? err.message : String(err))

export class StopController {
  private flow: Promise<void> | undefined
  private interrupting: RpcConnection | undefined
  private readonly interrupted = new Map<string, Promise<void>>()

  public constructor(private readonly run: StopHost) {}

  public childTurnStarted(turn: ChildTurn): void {
    if (this.interrupting) void this.interruptOnce(this.interrupting, turn)
  }

  public stop(mode: StopMode): Promise<void> {
    this.flow ??= this.stopFlow(mode).catch((err: unknown) => {
      log.error(`[${this.run.sessionId.slice(0, 8)}] Stop flow failed: ${errorText(err)}`)
    })
    return this.flow
  }

  public async interruptParent(): Promise<void> {
    const turnId = await this.run.codexTurnId()
    const threadId = this.run.threadId()
    const server = this.run.server()
    if (turnId !== undefined && threadId !== undefined && server) await this.interruptOnce(server.rpc, { threadId, turnId })
  }

  public stopSubtree(threads: string[], turns: ChildTurn[]): Promise<void> {
    return this.subtreeFlow(threads, turns).catch((err: unknown) => {
      log.error(`[${this.run.sessionId.slice(0, 8)}] per-task Stop failed: ${errorText(err)}`)
    })
  }

  public stopChildren(): Promise<void> | undefined {
    const turns = this.run.childTurns()
    return turns.length ? this.stopSubtree(this.run.runThreads().slice(1), turns) : undefined
  }

  private async subtreeFlow(threads: string[], turns: ChildTurn[]): Promise<void> {
    const server = this.run.server()
    if (!server) return
    await Promise.all(turns.map((t) => this.interruptOnce(server.rpc, t)))
    await this.run.childTurnsEnded(threads, TERMINAL_WAIT_MS)
    const targets = this.run.ledger.openIn(threads)
    if (!targets.length) return
    const scan = server.pid === undefined ? undefined : await this.run.reaper.scan(server.pid)
    const unmatched = await this.reap(scan, targets, () => threads)
    await this.archiveFallback(server.rpc, unmatched)
  }

  private async stopFlow(mode: StopMode): Promise<void> {
    const stoppedAtMs = Date.now()
    const kept = mode === 'stop' ? this.run.ledger.backgroundIn(this.run.runThreads()) : []
    this.run.latchStop()
    if (mode === 'stop') this.announce()
    const codexTurnId = await this.run.codexTurnId()
    const threadId = this.run.threadId()
    const server = this.run.server()
    if (codexTurnId === undefined || threadId === undefined || !server) return
    await this.interruptTurns(server.rpc, { threadId, turnId: codexTurnId })
    await this.run.terminal()
    const asked = mode === 'stop' || !this.run.reaper.slowScan
    const scan = asked && server.pid !== undefined ? await this.scanAwaitingLateStarts(server.pid, stoppedAtMs) : undefined
    const targets = this.run.ledger.openIn(this.run.runThreads()).filter((t) => !kept.includes(t))
    const unmatched = await this.reap(scan, targets, () => this.run.runThreads(), kept)
    if (mode === 'kill') return
    await this.archiveFallback(server.rpc, unmatched)
    await this.settleCards(targets, new Set(kept.map((t) => t.itemId)))
  }

  private async scanAwaitingLateStarts(pid: number, stoppedAtMs: number): Promise<ProcessScan> {
    const scan = await this.run.reaper.scan(pid)
    const threads = this.run.runThreads()
    const known = this.run.ledger.openIn(threads)
    const claimed = [...known, ...this.run.ledger.openOutside(threads)]
    if (scan.hasUnclaimed(claimed, stoppedAtMs - LATE_START_LOOKBACK_MS)) {
      await this.run.lateStarts(new Set(known.map((t) => t.itemId)), LATE_START_MS)
    }
    return scan
  }

  private announce(): void {
    this.run.keepPartial()
    this.run.emit({ type: 'turn.interrupted', sessionId: this.run.sessionId, turnId: this.run.turnId })
  }

  private async interruptTurns(rpc: RpcConnection, parent: ChildTurn): Promise<void> {
    this.interrupting = rpc
    await Promise.all([parent, ...this.run.childTurns()].map((t) => this.interruptOnce(rpc, t)))
  }

  private interruptOnce(rpc: RpcConnection, turn: ChildTurn): Promise<void> {
    const key = `${turn.threadId}/${turn.turnId}`
    let sent = this.interrupted.get(key)
    if (!sent) {
      sent = interruptTurn(rpc, turn)
      this.interrupted.set(key, sent)
    }
    return sent
  }

  private async reap(scan: ProcessScan | undefined, targets: ReapTarget[], threads: () => string[], kept: ReapTarget[] = []): Promise<ReapTarget[]> {
    if (!targets.length) return []
    const others = [...kept, ...this.run.ledger.openOutside(threads())]
    const result = scan ? await scan.reap(targets, others) : undefined
    const stillOpen = new Set(this.run.ledger.openIn(threads()))
    return (result?.unmatched ?? targets).filter((t) => stillOpen.has(t))
  }

  private archiveFallback(rpc: RpcConnection, unmatched: ReapTarget[]): Promise<void> {
    const { ledger, sessionId } = this.run
    return endByArchive(rpc, unmatched.map((t) => t.threadId), { ledger, sessionId, markUnloaded: (id) => this.run.markUnloaded(id) })
  }

  private async settleCards(targets: ReapTarget[], kept: ReadonlySet<string>): Promise<void> {
    const ids = [...new Set([...targets.map((t) => t.itemId), ...this.run.openCards()])].filter((id) => !kept.has(id))
    const pending = await this.run.completions(ids, LATE_COMPLETION_MS)
    this.run.afterSettle()
    const shown = new Set(this.run.openCards())
    const settled = new Set([...pending.filter((id) => shown.has(id)), ...this.run.unsettledCards()].filter((id) => !kept.has(id)))
    for (const e of interruptedCards(this.run.sessionId, [...settled])) this.run.emit(e)
  }
}

export async function endByArchive(
  rpc: RpcConnection,
  threadIds: string[],
  { ledger, sessionId, markUnloaded }: { ledger: Pick<CommandLedger, 'openIn'>; sessionId: string; markUnloaded: (threadId: string) => void }
): Promise<void> {
  for (const threadId of new Set(threadIds)) {
    const ending = ledger.openIn([threadId])
    for (const t of ending) t.stopping = true
    log.info(`[${sessionId.slice(0, 8)}] unmatched command on ${threadId}: archive → unarchive ends it`)
    try {
      await rpc.request('thread/archive', { threadId })
      await rpc.request('thread/unarchive', { threadId })
    } catch (err) {
      for (const t of ending) t.stopping = false
      log.warn(`archive fallback on ${threadId}: ${errorText(err)}`)
    }
    markUnloaded(threadId)
  }
}

export function interruptTurn(rpc: RpcConnection, turn: ChildTurn): Promise<void> {
  return rpc.request('turn/interrupt', { threadId: turn.threadId, turnId: turn.turnId }).then(
    () => undefined,
    (err: unknown) => log.warn(`turn/interrupt ${turn.threadId}/${turn.turnId}: ${errorText(err)}`)
  )
}

export function interruptOrphaned(handle: CodexServerHandle | undefined, threadId: string | undefined, turnId: string, sessionId: string): void {
  if (!handle || threadId === undefined) return
  log.warn(`[${sessionId.slice(0, 8)}] turn ${turnId} started after its Stop ended: interrupting it`)
  void interruptTurn(handle.rpc, { threadId, turnId })
}
