// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ActionCard } from '@shared/protocol'
import { CROSS_AGENT_TOOL } from '@shared/tool-kind'

export interface CallAsk {
  description: string
  prompt: string
}

interface Waiter {
  ask: CallAsk
  done(cardId: string | undefined): void
}

interface SessionCalls {
  cards: ActionCard[]
  waiters: Waiter[]
  claimed: Set<string>
}

const asks = (card: ActionCard, ask: CallAsk): boolean =>
  card.subtitle.trim() === ask.description.trim() && (card.prompt ?? '').trim() === ask.prompt.trim()

export class CallCards {
  private readonly sessions = new Map<string, SessionCalls>()

  public constructor(private readonly waitMs = 2000) {}

  public note(sessionId: string, card: ActionCard): void {
    if (card.tool !== CROSS_AGENT_TOOL || card.parentId !== undefined || card.prompt === undefined) return
    const s = this.of(sessionId)
    if (s.claimed.has(card.id)) return
    const waiter = s.waiters.find((w) => asks(card, w.ask))
    if (waiter) return this.give(s, waiter, card.id)
    s.cards = [...s.cards.filter((c) => c.id !== card.id), card]
  }

  public take(sessionId: string, ask: CallAsk): Promise<string | undefined> {
    const s = this.of(sessionId)
    const card = s.cards.find((c) => asks(c, ask))
    if (card) {
      s.cards = s.cards.filter((c) => c !== card)
      s.claimed.add(card.id)
      return Promise.resolve(card.id)
    }
    return new Promise((resolve) => {
      const waiter: Waiter = { ask, done: resolve }
      s.waiters.push(waiter)
      setTimeout(() => {
        if (!s.waiters.includes(waiter)) return
        s.waiters = s.waiters.filter((w) => w !== waiter)
        resolve(undefined)
      }, this.waitMs)
    })
  }

  public drop(sessionId: string): void {
    for (const w of this.sessions.get(sessionId)?.waiters ?? []) w.done(undefined)
    this.sessions.delete(sessionId)
  }

  private give(s: SessionCalls, waiter: Waiter, cardId: string): void {
    s.waiters = s.waiters.filter((w) => w !== waiter)
    s.claimed.add(cardId)
    waiter.done(cardId)
  }

  private of(sessionId: string): SessionCalls {
    let s = this.sessions.get(sessionId)
    if (!s) {
      s = { cards: [], waiters: [], claimed: new Set() }
      this.sessions.set(sessionId, s)
    }
    return s
  }
}
