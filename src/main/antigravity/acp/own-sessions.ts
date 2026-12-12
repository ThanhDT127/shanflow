// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { atomicWriteSync } from '../../platform/atomic-write'
import { logger } from '../../platform/logger'

const log = logger('antigravity/own-sessions')

export class AgyOwnSessions {
  private ids: Set<string> | undefined

  public constructor(
    private readonly file: string,
    private readonly seed: () => string[]
  ) {}

  public has(agyId: string): boolean {
    return this.load().has(agyId)
  }

  public add(agyId: string): void {
    const ids = this.load()
    if (ids.has(agyId)) return
    ids.add(agyId)
    this.save(ids)
  }

  private load(): Set<string> {
    if (this.ids) return this.ids
    try {
      this.ids = existsSync(this.file) ? new Set(JSON.parse(readFileSync(this.file, 'utf8')) as string[]) : undefined
    } catch (err) {
      log.warn(`unreadable ${this.file}: ${err instanceof Error ? err.message : String(err)}`)
    }
    if (!this.ids) {
      this.ids = new Set(this.seed())
      this.save(this.ids)
    }
    return this.ids
  }

  private save(ids: Set<string>): void {
    try {
      mkdirSync(dirname(this.file), { recursive: true })
      atomicWriteSync(this.file, JSON.stringify([...ids]))
    } catch (err) {
      log.warn(`own sessions not written: ${err instanceof Error ? err.message : String(err)}`)
    }
  }
}
