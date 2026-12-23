// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BridgeFn, ClaudeRulesApi } from '@shared/protocol'
import { command } from './command'

export const claudeRuleCommands: { [K in keyof ClaudeRulesApi]: BridgeFn<K> } = {
  readClaudeRules: command('readClaudeRules'),
  addClaudeRule: command('addClaudeRule'),
  removeClaudeRule: command('removeClaudeRule'),
  openClaudeSettings: command('openClaudeSettings')
}
