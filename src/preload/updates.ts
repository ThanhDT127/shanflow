// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BridgeFn, UpdateApi } from '@shared/protocol'
import { command } from './command'

export const updateCommands: { [K in keyof UpdateApi]: BridgeFn<K> } = {
  getUpdateState: command('getUpdateState'),
  startUpdate: command('startUpdate'),
  skipUpdate: command('skipUpdate'),
  restartToUpdate: command('restartToUpdate')
}
