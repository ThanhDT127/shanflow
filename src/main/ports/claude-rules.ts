// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ClaudeRule, RuleVerdict } from '@shared/protocol'

export interface RuleSource {
  source: string
  allow: string[]
  ask: string[]
  deny: string[]
}

export interface ClaudeRulesService {
  read(projectPath: string | null): Promise<ClaudeRule[]>
  add(projectPath: string, verdict: RuleVerdict, rule: string): void
  remove(projectPath: string | null, rule: ClaudeRule): void
  userFile(): string
}
