// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ServerNotification } from './server/protocol/ServerNotification'

export class LoadedThreads {
  private readonly loaded = new Map<string, number>()
  private readonly bareLoads = new Map<string, number>()
  private readonly limits = new Map<string, number | undefined>()

  public has(threadId: string, generation: number): boolean {
    return this.loaded.get(threadId) === generation
  }

  public limitOf(threadId: string): number | undefined {
    return this.limits.get(threadId)
  }

  public bare(threadId: string, generation: number): boolean {
    return this.bareLoads.get(threadId) === generation
  }

  public mark(threadId: string, generation: number, limit?: number | undefined): void {
    this.bareLoads.delete(threadId)
    this.loaded.set(threadId, generation)
    this.limits.set(threadId, limit)
  }

  public markBare(threadId: string, generation: number): void {
    if (!this.has(threadId, generation)) this.bareLoads.set(threadId, generation)
  }

  public unmark(threadId: string): void {
    this.loaded.delete(threadId)
    this.bareLoads.delete(threadId)
    this.limits.delete(threadId)
  }

  public clear(): void {
    this.loaded.clear()
    this.bareLoads.clear()
    this.limits.clear()
  }
}

export function unloadedThreadOf(n: ServerNotification): string | undefined {
  if (n.method === 'thread/closed') return n.params.threadId
  if (n.method === 'thread/status/changed' && n.params.status.type === 'notLoaded') return n.params.threadId
  return undefined
}
