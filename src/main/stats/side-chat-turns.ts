// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SideChatSpend } from '../ports'
import type { SessionRecord, TokenTurn } from './context-stats'

const turnOf = (s: SideChatSpend): TokenTurn => ({
  at: s.at,
  tokens: s.inputTotal + s.output,
  model: s.model ?? null,
  cacheRead: s.cacheRead,
  inputTotal: s.inputTotal,
  ...(s.cacheWrite > 0 ? { cacheWrite: s.cacheWrite } : {}),
  ...(s.promptTokens ? { promptTokens: s.promptTokens } : {})
})

export function withSideChats(records: SessionRecord[], spends: readonly SideChatSpend[]): SessionRecord[] {
  const bySession = new Map<string, TokenTurn[]>()
  for (const s of spends) {
    const turns = bySession.get(s.sessionId) ?? []
    turns.push(turnOf(s))
    bySession.set(s.sessionId, turns)
  }
  return records.map((r) => {
    const turns = r.sessionId === null ? undefined : bySession.get(r.sessionId)
    if (!turns || r.sessionId === null) return r
    bySession.delete(r.sessionId)
    return { ...r, tokenTurns: [...r.tokenTurns, ...turns].sort((a, b) => a.at - b.at) }
  })
}
