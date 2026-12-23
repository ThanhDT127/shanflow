// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createHash } from 'node:crypto'
import { join } from 'node:path'

export function hostDir(userData: string): string {
  return join(userData, 'browser-host')
}

export function helloFile(userData: string): string {
  return join(hostDir(userData), 'hello.bin')
}

export function channelPath(userData: string, platform: NodeJS.Platform): string {
  if (platform !== 'win32') return join(userData, 'browser.sock')
  const tag = createHash('sha256').update(userData.toLowerCase()).digest('hex').slice(0, 16)
  return `\\\\.\\pipe\\shanflow-browser-${tag}`
}
