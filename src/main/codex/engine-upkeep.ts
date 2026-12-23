// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { ActiveTurns } from './active-turns'
import { BackgroundCommands } from './background-commands'
import type { CommandLedger, ReapTarget } from './command-ledger'
import type { CommandReaper } from './command-reaper'
import type { IdleDelays } from './env'
import { IdleShutdown, type IdleShutdownParts } from './idle-shutdown'
import { IdleThreads, type IdleThreadsParts } from './idle-threads'
import { unloadedThreadOf } from './loaded-threads'
import { reapOrphans } from './orphan-reap'
import type { RunRegistry } from './run-registry'
import type { ServerNotification } from './server/protocol/ServerNotification'
import type { ServerExit } from './server/supervisor'
import { endByArchive } from './stop'

const KILL_WAIT_MS = 3_000

export type UpkeepParts = IdleShutdownParts &
  Omit<IdleThreadsParts, 'activeTurns'> & { registry: RunRegistry; ledger: CommandLedger; reaper: CommandReaper }

export class EngineUpkeep {
  public readonly activeTurns = new ActiveTurns()
  public readonly background: BackgroundCommands
  private readonly shutdown: IdleShutdown
  private readonly threads: IdleThreads
  private recyclePending = false

  public constructor(private readonly parts: UpkeepParts, delays: IdleDelays = {}) {
    this.shutdown = new IdleShutdown(parts, delays.serverMs)
    this.threads = new IdleThreads({ ...parts, activeTurns: this.activeTurns }, delays.threadMs)
    this.background = new BackgroundCommands({
      ledger: parts.ledger,
      sinkOf: (id) => parts.registry.sinkOf(id),
      endAlone: (t) => this.endOne(t),
      endAll: (threadId, sessionId) => this.endByArchive([threadId], sessionId),
      turnLive: (id) => parts.registry.running(id) || this.activeTurns.of(id) !== undefined
    })
    parts.registry.watch({ bound: (id) => this.threads.bound(id), released: (id) => this.threads.released(id), settled: () => this.settled() })
  }

  public observe(n: ServerNotification): void {
    if (unloadedThreadOf(n) === undefined) this.shutdown.active()
    this.activeTurns.observe(n)
    this.background.observe(n)
  }
  public touch(): void { this.shutdown.touch() }
  public arm(): void { this.shutdown.arm() }
  public dropThread(threadId: string, sessionId: string): void {
    const family = [threadId, ...this.parts.router.childrenOf(threadId)]
    if (this.parts.ledger.openIn(family).length) this.parts.registry.trackStop(threadId, this.endCommands(threadId, family, sessionId))
    this.threads.dropped(threadId)
    this.background.dropThread(threadId)
  }
  public releaseThread(threadId: string): void { this.threads.released(threadId) }

  public recycleWhenIdle(): void {
    this.recyclePending = true
    this.recycleIfIdle()
  }

  public cancelRecycle(): void { this.recyclePending = false }

  private settled(): void {
    this.touch()
    this.recycleIfIdle()
  }

  private async endOne(target: ReapTarget): Promise<boolean> {
    const pid = this.parts.supervisor.current()?.pid
    if (pid === undefined) return true
    const scan = await this.parts.reaper.scan(pid)
    const { reaped } = await scan.reap([target], this.parts.ledger.openOutside([]).filter((t) => t !== target))
    return reaped.length > 0
  }

  private async endByArchive(threadIds: string[], sessionId: string): Promise<void> {
    const { supervisor, ledger, loaded } = this.parts
    const server = supervisor.current()
    if (server) await endByArchive(server.rpc, threadIds, { ledger, sessionId, markUnloaded: (id) => loaded.unmark(id) })
  }

  private async endCommands(threadId: string, family: string[], sessionId: string): Promise<void> {
    const { supervisor, registry, ledger, reaper } = this.parts
    await registry.stopEnded(threadId, KILL_WAIT_MS)
    const server = supervisor.current()
    const targets = ledger.openIn(family)
    if (server?.pid === undefined || !targets.length) return
    const { unmatched } = await reaper.reap(server.pid, targets, ledger.openOutside(family))
    const open = new Set(ledger.openIn(family))
    await this.endByArchive(unmatched.filter((t) => open.has(t)).map((t) => t.threadId), sessionId)
  }

  private recycleIfIdle(): void {
    if (!this.recyclePending || !this.parts.registry.idle()) return
    this.recyclePending = false
    const { supervisor, reaper } = this.parts
    void supervisor.recycle((pid) => reaper.endAll(pid)).catch(() => undefined)
  }

  public serverExited(exit: ServerExit): void {
    this.recyclePending = false
    const orphans = exit.crashed ? this.parts.ledger.openOutside([]) : []
    for (const part of [this.activeTurns, this.threads, this.parts.loaded, this.background]) part.clear()
    this.parts.registry.serverExited()
    if (orphans.length) void reapOrphans(this.parts.reaper, orphans, this.parts.reaper.table.cwdOf)
  }
}
