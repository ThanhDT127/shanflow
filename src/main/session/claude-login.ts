// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Ports } from '../ports'
import type { AsideCoordinator } from './aside-coordinator'
import type { LimitContinue } from './plan/limit-continue'
import type { RemoteSyncCoordinator } from './remote-sync/remote-sync-coordinator'
import type { ScheduleCoreRef } from './schedule/schedule-core'
import type { TurnEngine } from './turn/turn-engine'

export const claudeProvider = (providers: Ports['providers']): string => (providers?.hasKey('claude') ? 'claude' : 'anthropic')

interface LoginFollowers {
  engine: Pick<TurnEngine, 'claudeLoginChanged'>
  asides: Pick<AsideCoordinator, 'loginChanged'>
  limitContinue: Pick<LimitContinue, 'dropClaude'>
  scheduleCore: ScheduleCoreRef
  remoteSync: Pick<RemoteSyncCoordinator, 'status' | 'stop'>
}

export function followClaudeLogin({ providers, sessionStore }: Pick<Ports, 'providers' | 'sessionStore'>, followers: LoginFollowers): void {
  const { engine, asides, limitContinue, scheduleCore, remoteSync } = followers
  providers?.onLoginChanged((change) => {
    scheduleCore.current?.loginChanged('claude')
    if (change === 'new-key') return
    engine.claudeLoginChanged(claudeProvider(providers))
    asides.loginChanged()
    if (!providers.hasKey('claude')) return
    limitContinue.dropClaude()
    for (const { id } of sessionStore.listAllSessions()) if (remoteSync.status(id).state !== 'off') void remoteSync.stop(id)
  })
}
