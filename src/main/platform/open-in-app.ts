// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { execFile, spawn } from 'node:child_process'

export function openPageIn(appPath: string, url: string, platform: NodeJS.Platform = process.platform): Promise<boolean> {
  return new Promise((resolve) => {
    if (platform === 'darwin') return void execFile('/usr/bin/open', ['-a', appPath, url], (err) => resolve(!err))
    const child = spawn(appPath, [url], { detached: true, stdio: 'ignore' })
    child.once('error', () => resolve(false))
    child.once('spawn', () => {
      child.unref()
      resolve(true)
    })
  })
}
