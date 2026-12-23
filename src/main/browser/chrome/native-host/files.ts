// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { dirname } from 'node:path'
import { atomicWriteSync } from '../../../platform/atomic-write'

export function writeIfChanged(path: string, text: string, mode?: number): void {
  if (existsSync(path) && readFileSync(path, 'utf8') === text) return
  mkdirSync(dirname(path), { recursive: true })
  atomicWriteSync(path, text)
  if (mode !== undefined) chmodSync(path, mode)
}

export function removeFile(path: string): void {
  rmSync(path, { force: true })
}
