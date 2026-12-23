// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { unloadedThreadOf } from './loaded-threads'
import type { ServerNotification } from './server/protocol/ServerNotification'
import type { ItemStartedNotification } from './server/protocol/v2/ItemStartedNotification'

export interface ReapTarget {
  threadId: string
  itemId: string
  command: string
  actions: string[]
  startedAtMs: number
  cwd?: string | undefined
  stopping?: boolean
}

const keyOf = (threadId: string, itemId: string): string => `${threadId}/${itemId}`

export class CommandLedger {
  private readonly open = new Map<string, Map<string, ReapTarget>>()
  private readonly movedPast = new Set<string>()

  public observe(n: ServerNotification): void {
    if (n.method === 'item/started') {
      if (n.params.item.type !== 'userMessage') this.movePast(n.params.threadId, n.params.item.id)
      this.started(n.params)
    } else if (n.method === 'item/completed') {
      this.open.get(n.params.threadId)?.delete(n.params.item.id)
      this.movedPast.delete(keyOf(n.params.threadId, n.params.item.id))
    }
    const unloaded = unloadedThreadOf(n)
    if (unloaded !== undefined) {
      for (const t of this.openIn([unloaded])) this.movedPast.delete(keyOf(t.threadId, t.itemId))
      this.open.delete(unloaded)
    }
  }

  public clear(): void {
    this.open.clear()
    this.movedPast.clear()
  }

  public openIn(threadIds: string[]): ReapTarget[] {
    return threadIds.flatMap((threadId) => [...(this.open.get(threadId)?.values() ?? [])])
  }

  public backgroundIn(threadIds: string[]): ReapTarget[] {
    return this.openIn(threadIds).filter((t) => this.movedPast.has(keyOf(t.threadId, t.itemId)))
  }

  public openOutside(threadIds: string[]): ReapTarget[] {
    const inside = new Set(threadIds)
    return [...this.open].filter(([threadId]) => !inside.has(threadId)).flatMap(([, items]) => [...items.values()])
  }

  private movePast(threadId: string, itemId: string): void {
    for (const t of this.open.get(threadId)?.values() ?? []) if (t.itemId !== itemId) this.movedPast.add(keyOf(threadId, t.itemId))
  }

  private started({ item, threadId, startedAtMs }: ItemStartedNotification): void {
    if (item.type !== 'commandExecution') return
    const items = this.open.get(threadId) ?? new Map<string, ReapTarget>()
    this.open.set(threadId, items)
    items.set(item.id, {
      threadId,
      itemId: item.id,
      command: item.command,
      actions: item.commandActions.map((action) => action.command),
      startedAtMs,
      cwd: item.cwd
    })
  }
}
