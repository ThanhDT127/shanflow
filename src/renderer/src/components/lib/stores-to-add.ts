// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ChromeExtensionStatus, ExtensionBrowser, ExtensionStore } from '@shared/protocol'

const BROWSER: Record<ExtensionStore, ExtensionBrowser> = { chrome: 'Chrome', edge: 'Edge' }

export function storesToAdd({ stores = [], installed = [], browser, profiles, turnedAway }: ChromeExtensionStatus): ExtensionStore[] {
  const named = new Set([browser, ...profiles.map((p) => p.browser), ...turnedAway])
  return stores.filter((store) => installed.includes(store) && !named.has(BROWSER[store]))
}
