// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { existsSync } from 'node:fs'
import { posix, win32 } from 'node:path'
import type { ExtensionStore } from '@shared/protocol'

export interface Computer {
  platform: NodeJS.Platform
  home: string
  env: NodeJS.ProcessEnv
}

const MAC_APP: Record<ExtensionStore, string> = { chrome: 'Google Chrome.app', edge: 'Microsoft Edge.app' }
const WIN_PROGRAM: Record<ExtensionStore, string> = {
  chrome: 'Google\\Chrome\\Application\\chrome.exe',
  edge: 'Microsoft\\Edge\\Application\\msedge.exe'
}

function places(store: ExtensionStore, { platform, home, env }: Computer): string[] {
  if (platform === 'darwin') return ['/Applications', posix.join(home, 'Applications')].map((dir) => posix.join(dir, MAC_APP[store]))
  if (platform !== 'win32') return []
  const roots = [env['LOCALAPPDATA'], env['ProgramFiles'], env['ProgramFiles(x86)']]
  return roots.flatMap((root) => (root ? [win32.join(root, WIN_PROGRAM[store])] : []))
}

export function browserApp(store: ExtensionStore, computer: Computer, exists: (path: string) => boolean = existsSync): string | undefined {
  return places(store, computer).find(exists)
}
