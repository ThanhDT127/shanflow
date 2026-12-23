// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { shell } from 'electron'
import type { ClaudeRule, RuleVerdict } from '@shared/protocol'
import type { HandlerContext, HandlersFor } from '../handler-context'
import { openUnlessRunnable } from './os'

export function permissionHandlers(
  ctx: HandlerContext
): HandlersFor<
  | 'answerPermission'
  | 'answerQuestion'
  | 'answerPlanDecision'
  | 'readClaudeRules'
  | 'addClaudeRule'
  | 'removeClaudeRule'
  | 'openClaudeSettings'
> {
  return {
    answerPermission: (requestId: string, decision) => ctx.manager.gates.answerPermission(requestId, decision),
    answerQuestion: async (requestId: string, answers: string[][] | null, sessionId: string) => {
      await ctx.manager.gates.answerQuestion(requestId, answers, sessionId)
    },
    answerPlanDecision: (requestId: string, decision) => ctx.manager.plans.answerPlanDecision(requestId, decision),
    readClaudeRules: (projectId: string | null) => ctx.manager.projectAdmin.readClaudeRules(projectId),
    addClaudeRule: (projectId: string, verdict: RuleVerdict, rule: string) =>
      ctx.manager.projectAdmin.addClaudeRule(projectId, verdict, rule),
    removeClaudeRule: (projectId: string | null, rule: ClaudeRule) => ctx.manager.projectAdmin.removeClaudeRule(projectId, rule),
    openClaudeSettings: async () => {
      const file = ctx.manager.projectAdmin.claudeSettingsFile()
      if (file) await openUnlessRunnable(file, () => shell.openPath(file))
    }
  }
}
