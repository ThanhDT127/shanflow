// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ActionCard } from '@shared/protocol'
import { CROSS_AGENT_TOOL, START_WORKFLOW_TOOL } from '@shared/tool-kind'

export interface CallAsk {
  description: string
  prompt: string
}

export interface CardRule<A> {
  tool: string
  ready(card: ActionCard): boolean
  matches(card: ActionCard, ask: A): boolean
}

interface Waiter<A> {
  ask: A
  done(cardId: string | undefined): void
}

interface SessionCalls<A> {
  pending: AbortController
  cards: ActionCard[]
  waiters: Waiter<A>[]
  claimed: Set<string>
}

export const CROSS_AGENT_CARDS: CardRule<CallAsk> = {
  tool: CROSS_AGENT_TOOL,
  ready: (card) => card.prompt !== undefined,
  matches: (card, ask) => card.subtitle.trim() === ask.description.trim() && (card.prompt ?? '').trim() === ask.prompt.trim()
}

export const WORKFLOW_CARDS: CardRule<void> = { tool: START_WORKFLOW_TOOL, ready: () => true, matches: () => true }

export class CallCards<A> {
  private readonly sessions = new Map<string, SessionCalls<A>>()

  public constructor(
    private readonly rule: CardRule<A>,
    private readonly waitMs = 2000
  ) {}

  public note(sessionId: string, card: ActionCard): void {
    if (card.tool !== this.rule.tool || card.parentId !== undefined || !this.rule.ready(card)) return
    const s = this.of(sessionId)
    if (s.claimed.has(card.id)) return
    const waiter = s.waiters.find((w) => this.rule.matches(card, w.ask))
    if (waiter) return this.give(s, waiter, card.id)
    s.cards = [...s.cards.filter((c) => c.id !== card.id), card]
  }

  public take(sessionId: string, ask: A): Promise<string | undefined> {
    const s = this.of(sessionId)
    const card = s.cards.find((c) => this.rule.matches(c, ask))
    if (card) {
      s.cards = s.cards.filter((c) => c !== card)
      s.claimed.add(card.id)
      return Promise.resolve(card.id)
    }
    return new Promise((resolve) => {
      const waiter: Waiter<A> = { ask, done: resolve }
      s.waiters.push(waiter)
      setTimeout(() => {
        if (!s.waiters.includes(waiter)) return
        s.waiters = s.waiters.filter((w) => w !== waiter)
        resolve(undefined)
      }, this.waitMs)
    })
  }

  public starting(sessionId: string): AbortSignal {
    return this.of(sessionId).pending.signal
  }

  public cancel(sessionId: string): void {
    const current = this.sessions.get(sessionId)
    if (!current) return
    current.pending.abort()
    current.pending = new AbortController()
    for (const w of current.waiters.splice(0)) w.done(undefined)
    current.cards = []
  }

  public dispose(): void {
    for (const id of this.sessions.keys()) this.drop(id)
  }

  public drop(sessionId: string): void {
    this.cancel(sessionId)
    this.sessions.delete(sessionId)
  }

  private give(s: SessionCalls<A>, waiter: Waiter<A>, cardId: string): void {
    s.waiters = s.waiters.filter((w) => w !== waiter)
    s.claimed.add(cardId)
    waiter.done(cardId)
  }

  private of(sessionId: string): SessionCalls<A> {
    let s = this.sessions.get(sessionId)
    if (!s) {
      s = { pending: new AbortController(), cards: [], waiters: [], claimed: new Set() }
      this.sessions.set(sessionId, s)
    }
    return s
  }
}
