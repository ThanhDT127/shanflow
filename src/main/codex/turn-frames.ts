// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent } from '@shared/protocol'
import { logger } from '../platform/logger'
import type { CommandLedger } from './command-ledger'
import type { SubAgentsPort } from './features'
import type { LiveNormalizer } from './normalize'
import { frameIds } from './normalize-events'
import type { ServerNotification } from './server/protocol/ServerNotification'
import type { ThreadTokenUsage } from './server/protocol/v2/ThreadTokenUsage'
import type { Turn } from './server/protocol/v2/Turn'
import { reengagementsOf, spawnsOf } from './spawns'
import { threadIdOf } from './thread-router'
import { Waiters } from './waiters'

export interface TurnFramesHost {
  readonly normalizer: LiveNormalizer
  readonly ledger: CommandLedger
  readonly subAgents: Pick<SubAgentsPort, 'spawned' | 'reengaged' | 'parentFrame' | 'childFrame' | 'openCards'>
  emit(e: AgentEvent): void
  ownFrame(n: ServerNotification): void
  adoptChild(parentThreadId: string, childThreadId: string): void
  childTurnStarted(turn: ChildTurn): void
  onTurnEnd(turn: Turn): void
  agentsEnded(): void
  seedUsage(usage: ThreadTokenUsage, threadId: string): void
}

export interface ChildTurn {
  threadId: string
  turnId: string
}

const PENDING_CHILD_GRACE_MS = 5_000

const log = logger('codex/turn')

export class TurnFrames {
  private readonly early: ServerNotification[] = []
  private readonly liveChildTurns = new Map<string, string>()
  private readonly adopted = new Set<string>()
  private readonly pendingChildren = new Map<string, ReturnType<typeof setTimeout>>()
  private readonly waiters = new Waiters()
  private threadId: string | undefined
  private codexTurnId: string | undefined
  private parentOver = false
  private lost = false

  public constructor(private readonly host: TurnFramesHost) {}

  public bind(threadId: string): void {
    this.threadId = threadId
  }

  public start(codexTurnId: string): void {
    this.codexTurnId = codexTurnId
    for (const n of this.early.splice(0)) {
      if (n.method === 'thread/tokenUsage/updated' && n.params.turnId !== codexTurnId) this.host.seedUsage(n.params.tokenUsage, n.params.threadId)
      else this.route(n)
    }
    this.waiters.poke()
  }

  public accept(n: ServerNotification): void {
    if (this.codexTurnId === undefined) this.early.push(n)
    else this.route(n)
    this.waiters.poke()
  }

  public serverLost(): void {
    this.lost = true
    this.liveChildTurns.clear()
    for (const child of [...this.pendingChildren.keys()]) this.endGrace(child)
    this.waiters.poke()
  }

  public runThreads(): string[] {
    return this.threadId === undefined ? [] : [this.threadId, ...this.adopted]
  }

  public childTurns(): ChildTurn[] {
    return [...this.liveChildTurns].map(([threadId, turnId]) => ({ threadId, turnId }))
  }

  public workingAgents(): string[] {
    return [...new Set([...this.liveChildTurns.keys(), ...this.pendingChildren.keys()])]
  }

  public terminal(timeoutMs: number): Promise<void> {
    return this.waiters.until(() => this.parentOver || this.lost, timeoutMs)
  }

  public parentEnded(): boolean {
    return this.parentOver
  }

  public parentLive(): boolean {
    return this.codexTurnId !== undefined && !this.parentOver
  }

  public childTurnsEnded(threads: string[], timeoutMs: number): Promise<void> {
    return this.waiters.until(() => this.lost || !threads.some((t) => this.liveChildTurns.has(t)), timeoutMs)
  }

  public async completions(itemIds: string[], timeoutMs: number): Promise<string[]> {
    const pending = (): string[] => itemIds.filter((id) => this.isOpen(id))
    await this.waiters.until(() => this.lost || !pending().length, timeoutMs)
    return pending()
  }

  public lateStarts(known: ReadonlySet<string>, timeoutMs: number): Promise<void> {
    const started = (): boolean => this.host.ledger.openIn(this.runThreads()).some((t) => !known.has(t.itemId))
    return this.waiters.until(() => this.lost || started(), timeoutMs)
  }

  private isOpen(itemId: string): boolean {
    if (this.host.normalizer.openCards().includes(itemId) || this.host.subAgents.openCards().includes(itemId)) return true
    return this.host.ledger.openIn(this.runThreads()).some((t) => t.itemId === itemId)
  }

  private route(n: ServerNotification): void {
    const threadId = threadIdOf(n)
    if (threadId === undefined) return
    if (threadId === this.threadId) this.routeParent(n, threadId)
    else this.routeChild(n, threadId)
  }

  private routeParent(n: ServerNotification, threadId: string): void {
    if (n.method === 'turn/completed') return this.parentCompleted(n.params.turn)
    const { turnId } = frameIds(n)
    if (turnId === undefined || turnId === this.codexTurnId) {
      this.host.ownFrame(n)
      this.adoptSpawns(n)
      this.emitAll(this.host.normalizer.accept(n))
      this.host.subAgents.parentFrame(n)
    } else if (n.method === 'item/completed') {
      this.emitAll(this.host.normalizer.acceptLateCompletion(n.params.item))
    } else if (n.method === 'turn/started') {
      log.info(`thread ${threadId} started turn ${turnId}, which the app did not request`)
    }
  }

  private routeChild(n: ServerNotification, threadId: string): void {
    this.host.ownFrame(n)
    this.adoptSpawns(n)
    if (n.method === 'turn/started') {
      this.liveChildTurns.set(threadId, n.params.turn.id)
      this.endGrace(threadId)
      this.host.childTurnStarted({ threadId, turnId: n.params.turn.id })
    } else if (n.method === 'turn/completed' && this.liveChildTurns.get(threadId) === n.params.turn.id) {
      this.liveChildTurns.delete(threadId)
    }
    this.host.subAgents.childFrame(n, threadId)
    if (n.method === 'turn/completed') this.agentEnded()
  }

  private adoptSpawns(n: ServerNotification): void {
    for (const spawn of spawnsOf(n)) {
      if (!this.adopt(spawn.childThreadId)) continue
      this.pendingChildren.set(spawn.childThreadId, setTimeout(() => this.graceExpired(spawn.childThreadId), PENDING_CHILD_GRACE_MS))
      this.host.subAgents.spawned(spawn)
      this.host.adoptChild(spawn.spawnerThreadId, spawn.childThreadId)
    }
    for (const again of reengagementsOf(n)) {
      if (!this.adopt(again.childThreadId)) continue
      this.host.subAgents.reengaged(again)
      this.host.adoptChild(again.spawnerThreadId, again.childThreadId)
    }
  }

  private adopt(child: string): boolean {
    if (this.adopted.has(child)) return false
    this.adopted.add(child)
    return true
  }

  private graceExpired(child: string): void {
    this.pendingChildren.delete(child)
    this.agentEnded()
  }

  private endGrace(child: string): void {
    clearTimeout(this.pendingChildren.get(child))
    this.pendingChildren.delete(child)
  }

  private parentCompleted(turn: Turn): void {
    if (turn.id !== this.codexTurnId || this.parentOver) return
    this.parentOver = true
    if (turn.status !== 'completed') for (const child of [...this.pendingChildren.keys()]) this.endGrace(child)
    this.host.onTurnEnd(turn)
  }

  private agentEnded(): void {
    if (this.parentOver && !this.workingAgents().length) this.host.agentsEnded()
  }

  private emitAll(events: AgentEvent[]): void {
    for (const e of events) this.host.emit(e)
  }
}
