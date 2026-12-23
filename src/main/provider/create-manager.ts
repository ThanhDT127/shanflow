// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { app } from 'electron'
import { join } from 'node:path'
import type { SettingsStore } from '../ports'
import { PROVIDERS } from '@shared/providers'
import { checkAnthropicKey } from './key-check'
import { ProviderKeyStore } from './keys'
import { safeStorageCipher } from './cipher'
import { ProviderManager } from './manager'

export function createProviderKeys(): ProviderKeyStore {
  return new ProviderKeyStore(join(app.getPath('userData'), 'provider-keys.json'), safeStorageCipher())
}

type ProcessWatch = (listener: (token: string, started: boolean) => void) => void

export function createProviderManager({ settings }: { settings: SettingsStore }, keys: ProviderKeyStore, watchProcesses: ProcessWatch): ProviderManager {
  const anthropic = (!app.isPackaged && process.env.CCUI_ANTHROPIC_API) || PROVIDERS.claude.baseUrl
  const manager = new ProviderManager({
    getSettings: () => settings.getSettings(),
    saveSettings: (patch) => settings.saveSettings(patch),
    keys,
    keyChecks: { claude: checkAnthropicKey(anthropic) },
    upstream: (p) => (p === 'claude' ? anthropic : PROVIDERS[p].baseUrl)
  })
  watchProcesses((token, started) => manager.engineProcess(token, started))
  return manager
}
