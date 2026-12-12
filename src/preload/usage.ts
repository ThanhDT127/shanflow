// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AnalyticsApi, BridgeFn, NearLimitApi, UsageAnalyticsApi } from '@shared/protocol'
import { command } from './command'

export const usageCommands: { [K in keyof (AnalyticsApi & NearLimitApi & UsageAnalyticsApi)]: BridgeFn<K> } = {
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
  countUsage: command('countUsage')
}
