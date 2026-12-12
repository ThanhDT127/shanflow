// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BridgeFn, RemoteSyncApi } from '@shared/protocol'
import { command } from './command'

export const remoteSyncCommands: { [K in keyof RemoteSyncApi]: BridgeFn<K> } = {
  startRemoteSync: command('startRemoteSync'),
  stopRemoteSync: command('stopRemoteSync'),
  getRemoteSyncStatus: command('getRemoteSyncStatus'),
  startCodexPairing: command('startCodexPairing'),
  endCodexPairing: command('endCodexPairing'),
  revokeCodexRemoteDevice: command('revokeCodexRemoteDevice'),
  watchCodexSession: command('watchCodexSession')
}
