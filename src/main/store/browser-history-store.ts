// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { join } from 'node:path'
import type { BrowserHistoryEntry } from '@shared/protocol'
import { atomicWriteSync, loadJsonFileSync } from '../platform/atomic-write'
import type { BrowserHistoryRows } from '../ports'
import { logger } from '../platform/logger'

const WRITE_MS = 500
const RETRY_MS = 30_000
const blog = logger('browser-history')

export class BrowserHistoryStore implements BrowserHistoryRows {
  private readonly path: string
  private data: Record<string, BrowserHistoryEntry[]> | null = null
  private timer: ReturnType<typeof setTimeout> | null = null
  private failing = false

  public constructor(dir: string) {
    this.path = join(dir, 'browser-history.json')
  }

  public load(projectPath: string): BrowserHistoryEntry[] {
    return [...(this.rows()[projectPath] ?? [])]
  }

  public save(projectPath: string, rows: readonly BrowserHistoryEntry[]): void {
    this.rows()[projectPath] = [...rows]
    this.writeSoon()
  }

  public drop(projectPath: string): void {
    const data = this.rows()
    if (!(projectPath in data)) return
    delete data[projectPath]
    this.writeSoon()
  }

  private rows(): Record<string, BrowserHistoryEntry[]> {
    if (!this.data) {
      const loaded = loadJsonFileSync<Record<string, BrowserHistoryEntry[]>>(this.path)
      this.data = loaded.present ? loaded.value : {}
    }
    return this.data
  }

  private writeSoon(delay = WRITE_MS): ReturnType<typeof setTimeout> {
    if (this.timer) clearTimeout(this.timer)
    this.timer = setTimeout(() => {
      this.timer = null
      try {
        atomicWriteSync(this.path, JSON.stringify(this.data))
        this.failing = false
      } catch (err) {
        if (!this.failing) blog.error('browser history not saved; retrying', err)
        this.failing = true
        this.writeSoon(RETRY_MS).unref?.()
      }
    }, delay)
    return this.timer
  }
}
