// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AnalyticsApi, BridgeFn, GrowthAskApi, NearLimitApi, UsageAnalyticsApi } from '@shared/protocol'
import { command } from './command'

export const usageCommands: { [K in keyof (AnalyticsApi & NearLimitApi & UsageAnalyticsApi & GrowthAskApi)]: BridgeFn<K> } = {
  getPlanUsage: command('getPlanUsage'),
  getSavedPlanUsage: command('getSavedPlanUsage'),
  getPlanUsageHistory: command('getPlanUsageHistory'),
  getNearLimitWarnings: command('getNearLimitWarnings'),
  answerNearLimit: command('answerNearLimit'),
  getNearLimitSessions: command('getNearLimitSessions'),
  getContextStats: command('getContextStats'),
  getUsageStats: command('getUsageStats'),
  getCachedUsageStats: command('getCachedUsageStats'),
  getAnalytics: command('getAnalytics'),
  setAnalyticsConsent: command('setAnalyticsConsent'),
  countUsage: command('countUsage'),
  starAsk: command('starAsk'),
  answerQuitAsk: command('answerQuitAsk')
}
