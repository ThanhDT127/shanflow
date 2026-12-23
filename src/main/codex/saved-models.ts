// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { CODEX_DEFAULT_MODEL } from '@shared/codex'
import type { SupportedModel } from '@shared/protocol'
import { atomicWriteSync } from '../platform/atomic-write'
import { logger } from '../platform/logger'

const log = logger('codex/saved-models')

const isEntry = (m: unknown): m is SupportedModel =>
  typeof (m as SupportedModel)?.value === 'string' && typeof (m as SupportedModel).displayName === 'string'

export class SavedCodexModels {
  private models: SupportedModel[] | undefined

  public constructor(private readonly file: string | undefined) {}

  public read(): SupportedModel[] {
    this.models ??= this.load()
    return this.models
  }

  public write(models: SupportedModel[]): void {
    if (JSON.stringify(models) === JSON.stringify(this.read())) return
    this.models = models
    if (!this.file) return
    try {
      mkdirSync(dirname(this.file), { recursive: true })
      atomicWriteSync(this.file, JSON.stringify(models))
    } catch (err) {
      log.warn(`models not saved: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  private load(): SupportedModel[] {
    if (!this.file) return []
    try {
      const raw = JSON.parse(readFileSync(this.file, 'utf8')) as unknown
      const models = Array.isArray(raw) ? raw.filter(isEntry) : []
      const entry = models.find((m) => m.value === CODEX_DEFAULT_MODEL)
      if (entry && !entry.shortLabel) {
        const label = /^(.+) · Codex default$/.exec(entry.description)?.[1]
        if (label) entry.shortLabel = label
      }
      return models
    } catch {
      return []
    }
  }
}
