// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { readFileSync } from 'node:fs'
import { atomicWriteSync } from '../../platform/atomic-write'

export class BadVersions {
  public constructor(private readonly file: string) {}

  public has(version: string): boolean {
    return this.read().includes(version)
  }

  public mark(version: string): boolean {
    const known = this.read()
    if (known.includes(version)) return false
    atomicWriteSync(this.file, JSON.stringify([...known, version]))
    return true
  }

  private read(): string[] {
    try {
      const list: unknown = JSON.parse(readFileSync(this.file, 'utf8'))
      return Array.isArray(list) ? list.filter((v): v is string => typeof v === 'string') : []
    } catch {
      return []
    }
  }
}
