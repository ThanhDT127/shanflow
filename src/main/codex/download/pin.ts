// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import pins from './pins.json'

export const CODEX_DOWNLOAD_VERSION: string = pins.version

export interface CodexPackagePin {
  integrity: string
  bytes: number
}

const PINS: Readonly<Record<string, CodexPackagePin>> = pins.packages

export interface CodexPackage extends CodexPackagePin {
  version: string
  name: string
  url: string
}

export function codexPackageFor(platform: string, arch: string): CodexPackage | undefined {
  const key = `${platform}-${arch}`
  const pin = PINS[key]
  if (!pin) return undefined
  const name = `${CODEX_DOWNLOAD_VERSION}-${key}`
  return { ...pin, version: CODEX_DOWNLOAD_VERSION, name, url: `https://registry.npmjs.org/@openai/codex/-/codex-${name}.tgz` }
}
