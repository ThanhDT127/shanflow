// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export type RuleVerdict = 'allow' | 'ask' | 'deny'

export type RuleFile = 'user' | 'project' | 'local' | 'managed'

export interface ClaudeRule {
  verdict: RuleVerdict
  rule: string
  file: RuleFile
}

export interface ClaudeRulesApi {
  readClaudeRules(projectId: string | null): Promise<ClaudeRule[]>
  addClaudeRule(projectId: string, verdict: RuleVerdict, rule: string): Promise<ClaudeRule[]>
  removeClaudeRule(projectId: string | null, rule: ClaudeRule): Promise<ClaudeRule[]>
  openClaudeSettings(): Promise<void>
}
