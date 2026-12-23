// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { blockItemId } from './item-ids'

export interface MessageBlock {
  id: string
  note: boolean
  thinkingOrdinal: number
}

interface Seen {
  count: number
  thinking: number
  last: string | undefined
}

const NONE: Seen = { count: 0, thinking: 0, last: undefined }

export class MessageBlocks {
  private readonly seen = new Map<string, Seen>()

  public next(owner: string, type: string | undefined): MessageBlock {
    const { count, thinking, last } = this.seen.get(owner) ?? NONE
    const thinks = type === 'thinking'
    this.seen.set(owner, { count: count + 1, thinking: thinking + (thinks ? 1 : 0), last: type })
    return { id: blockItemId(owner, count), note: thinks && last === 'thinking', thinkingOrdinal: thinking }
  }

  public count(owner: string): number {
    return this.seen.get(owner)?.count ?? 0
  }
}
