// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { logger } from '../platform/logger'

const log = logger('codex-models')

interface CachedModel {
  slug?: string
  context_window?: number
  effective_context_window_percent?: number
}

export function cachedModelWindows(home = process.env.CODEX_HOME || join(homedir(), '.codex')): Map<string, number> {
  const windows = new Map<string, number>()
  try {
    const { models } = JSON.parse(readFileSync(join(home, 'models_cache.json'), 'utf8')) as { models?: CachedModel[] }
    for (const m of models ?? []) {
      if (!m.slug || !m.context_window) continue
      windows.set(m.slug, Math.round((m.context_window * (m.effective_context_window_percent ?? 100)) / 100))
    }
  } catch (e) {
    log.debug(`model cache unread: ${e instanceof Error ? e.message : e}`)
  }
  return windows
}
