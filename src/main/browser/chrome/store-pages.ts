// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ExtensionStore } from '@shared/protocol'

export type StorePages = Partial<Record<ExtensionStore, string>>

const LISTED: StorePages = {
  chrome: 'https://chromewebstore.google.com/detail/kfglanondcemeaploakegialaafjnkjk',
  edge: 'https://microsoftedge.microsoft.com/addons/detail/hnaamillifjbaadjjfimhkbgpmefcnpk'
}

const STORE_HOMES: StorePages = {
  chrome: 'https://chromewebstore.google.com/',
  edge: 'https://microsoftedge.microsoft.com/addons/'
}

export function shownStorePages(env: NodeJS.ProcessEnv = process.env): StorePages | undefined {
  if (env.CCUI_EXTENSION_STORES === '1') return STORE_HOMES
  return Object.keys(LISTED).length ? LISTED : undefined
}
