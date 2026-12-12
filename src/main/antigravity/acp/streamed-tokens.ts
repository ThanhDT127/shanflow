// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent } from '@shared/protocol'

const CHARS_PER_TOKEN = 4
const EVERY_MS = 250

export class StreamedTokens {
  private chars = 0
  private shown = 0
  private shownAt = -Infinity

  public constructor(private readonly now: () => number = Date.now) {}

  public around(e: AgentEvent, sessionId: string, turnId: string): AgentEvent[] {
    if (e.type === 'assistant.delta' || e.type === 'thinking.delta') {
      this.chars += e.text.length
      return this.now() - this.shownAt >= EVERY_MS ? [e, this.tokens(sessionId, turnId)] : [e]
    }
    return this.chars === this.shown ? [e] : [this.tokens(sessionId, turnId), e]
  }

  private tokens(sessionId: string, turnId: string): AgentEvent {
    this.shown = this.chars
    this.shownAt = this.now()
    return { type: 'tokens', sessionId, turnId, tokens: Math.round(this.chars / CHARS_PER_TOKEN) }
  }
}
