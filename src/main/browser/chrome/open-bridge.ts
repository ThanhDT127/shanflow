// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { logger } from '../../platform/logger'
import { ChromeBridge } from './bridge'
import type { StorePages } from './store-pages'

const log = logger('browser/chrome')

export function openChromeBridge(userData: string, folder: string, stores: StorePages | undefined): ChromeBridge {
  const bridge = new ChromeBridge({ userData, folder, stores })
  bridge.start().catch((err: unknown) => log.warn(`can't listen for the browser extension: ${String(err)}`))
  return bridge
}
