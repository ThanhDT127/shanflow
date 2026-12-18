// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { app } from 'electron'
import { join } from 'path'
import type { AgentEvent } from '@shared/protocol'
import { countingTurnsSent, GrowthAsks } from '../analytics/growth-asks'
import { httpQuitAnswerSender, JsonAskStore } from '../analytics/adapters/growth-ask-adapters'
import type { AnalyticsService } from '../analytics/analytics-service'
import type { SessionStore, UsageCounter } from '../ports'
import { appChannel } from './app-channel'

export interface QuitAskHooks {
  relaunches(): boolean
  raiseWindow(): void
}

export interface GrowthAskWiring {
  asks: GrowthAsks
  usage: UsageCounter
  tap(e: AgentEvent): void
  quitHooks(hooks: QuitAskHooks): {
    quitting(via: 'user' | 'shutdown', busy: boolean): Promise<void> | undefined
    asksOnQuit(): boolean
  }
}

export function wireGrowthAsks(
  analytics: AnalyticsService,
  sessions: Pick<SessionStore, 'listSessions'>,
  emit: (event: AgentEvent) => void
): GrowthAskWiring {
  const asks = new GrowthAsks({
    store: new JsonAskStore(join(app.getPath('userData'), 'asks.json')),
    usage: analytics,
    send: httpQuitAnswerSender(__API_URL__, { appVersion: app.getVersion(), platform: process.platform }),
    enabled: appChannel() !== 'dev',
    existingInstall: () => sessions.listSessions().length > 0
  })
  return {
    asks,
    usage: countingTurnsSent(analytics, asks),
    tap: (e) => {
      const due = asks.tap(e)
      if (due) emit({ type: 'star.ask', sessionId: due })
    },
    quitHooks: (hooks) => ({
      quitting: (via, busy) => {
        const holds = [analytics.quit(via, busy), asks.pendingSend()].filter((p) => p !== undefined)
        return holds.length ? Promise.all(holds).then(() => undefined) : undefined
      },
      asksOnQuit: () => {
        if (hooks.relaunches() || !asks.quitAskDue()) return false
        hooks.raiseWindow()
        emit({ type: 'quit.ask' })
        return true
      }
    })
  }
}
