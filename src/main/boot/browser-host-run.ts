// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { app } from 'electron'
import { join } from 'node:path'
import type { BrowserHostRun } from '../browser/chrome/host-run'
import { sharedUserDataDir } from './flavor'

export function browserHostRun(): BrowserHostRun {
  return {
    userData: app.getPath('userData'),
    ownProfile: !app.commandLine.hasSwitch('user-data-dir'),
    releasedData: app.isPackaged ? undefined : join(app.getPath('appData'), sharedUserDataDir()),
    home: app.getPath('home'),
    platform: process.platform,
    env: process.env
  }
}
