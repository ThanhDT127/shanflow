// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ActiveTurns } from './active-turns'
import type { RunRegistry } from './run-registry'
import type { ThreadRouter } from './thread-router'
import { ThreadUnsubscriber, type ThreadUnsubscribeParts } from './thread-unsubscribe'

export const IDLE_THREAD_MS = 30 * 60_000
export const MAX_IDLE_THREADS = 4

export interface IdleThreadsParts extends ThreadUnsubscribeParts {
  registry: Pick<RunRegistry, 'busy'>
  activeTurns: Pick<ActiveTurns, 'of'>
  router: Pick<ThreadRouter, 'childrenOf'>
  watched?: { keeps(threadId: string): boolean } | undefined
}

export class IdleThreads {
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>()
  private readonly unsubscriber: ThreadUnsubscriber

  public constructor(
    private readonly parts: IdleThreadsParts,
    private readonly delayMs: number = IDLE_THREAD_MS,
    private readonly maxIdle: number = MAX_IDLE_THREADS
  ) {
    this.unsubscriber = new ThreadUnsubscriber(parts)
  }

  public released(threadId: string): void {
    this.bound(threadId)
    const timer = setTimeout(() => void this.unsubscribe(threadId), this.delayMs)
    timer.unref?.()
    this.timers.set(threadId, timer)
    this.evictOverCap()
  }

  public bound(threadId: string): void {
    clearTimeout(this.timers.get(threadId))
    this.timers.delete(threadId)
  }

  public dropped(threadId: string): void {
    this.bound(threadId)
    if (this.unsubscriber.keepDropped(threadId)) void this.unsubscribe(threadId)
  }

  public clear(): void {
    for (const threadId of [...this.timers.keys()]) this.bound(threadId)
    this.unsubscriber.clear()
  }

  private async unsubscribe(threadId: string): Promise<void> {
    this.timers.delete(threadId)
    const handle = this.unsubscriber.loadedOn(threadId)
    if (!handle) return
    if (this.familyHeld(threadId)) return this.released(threadId)
    await this.unsubscriber.release(handle, threadId, [threadId, ...this.parts.router.childrenOf(threadId)])
  }

  private evictOverCap(): void {
    const waiting = [...this.timers.keys()].filter((id) => this.unsubscriber.loadedOn(id))
    if (waiting.length <= this.maxIdle) return
    const oldest = waiting.find((id) => !this.familyHeld(id))
    if (oldest === undefined) return
    this.bound(oldest)
    void this.unsubscribe(oldest)
  }

  private familyHeld(threadId: string): boolean {
    return [threadId, ...this.parts.router.childrenOf(threadId)].some((id) => this.held(id))
  }

  private held(threadId: string): boolean {
    const { registry, activeTurns, watched } = this.parts
    return registry.busy(threadId) || activeTurns.of(threadId) !== undefined || watched?.keeps(threadId) === true
  }
}
