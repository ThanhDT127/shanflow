// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AsideUsage } from './agent-run'

export interface SideChatSpend extends AsideUsage {
  at: number
  sessionId: string
}

export interface SideChatSpendLog {
  record(sessionId: string, usage: AsideUsage): void
  spends(): Promise<SideChatSpend[]>
}
