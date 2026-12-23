// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BridgeFn, ProviderApi, SettingsApi } from '@shared/protocol'
import { command } from './command'

export const settingsCommands: { [K in keyof (SettingsApi & ProviderApi)]: BridgeFn<K> } = {
  getSettings: command('getSettings'),
  getLocale: command('getLocale'),
  saveSettings: command('saveSettings'),
  saveProjectSettings: command('saveProjectSettings'),
  saveSessionOptions: command('saveSessionOptions'),
  saveSessionOrder: command('saveSessionOrder'),
  saveDynamicWorkflows: command('saveDynamicWorkflows'),
  listProviders: command('listProviders'),
  setProviderKey: command('setProviderKey'),
  cancelProviderKey: command('cancelProviderKey'),
  clearProviderKey: command('clearProviderKey'),
  saveProviderSettings: command('saveProviderSettings')
}
