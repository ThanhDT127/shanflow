// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import type { PluginRoster } from '@shared/protocol'
import type { ClaudeSkillCatalog } from '../ports'
import { atomicWriteSync } from '../platform/atomic-write'
import { logger } from '../platform/logger'

const log = logger('composer/claude-skills')
const FRESH_MS = 60_000

export interface ClaudeSkillSources {
  file: string | undefined
  disk(cwd: string): Set<string>
  roster(cwd: string): Promise<PluginRoster>
}

export function pluginSkillNames(roster: PluginRoster): string[] {
  return roster.marketplaces
    .flatMap((m) => m.plugins)
    .filter((p) => p.enabled)
    .flatMap((p) => p.parts.filter((x) => x.kind === 'skills').map((x) => `${p.name}:${x.name}`))
}

export class SavedClaudeSkills implements ClaudeSkillCatalog {
  private reported: Set<string> | undefined
  private readonly plugins = new Map<string, { names: string[]; at: number }>()
  private readonly reading = new Set<string>()

  public constructor(
    private readonly src: ClaudeSkillSources,
    private readonly now: () => number = Date.now
  ) {}

  public engineSkills(cwd: string): string[] {
    this.refresh(cwd)
    return [...new Set([...(this.plugins.get(cwd)?.names ?? []), ...this.saved()])]
  }

  public noteInit(cwd: string, names: string[]): void {
    const disk = this.src.disk(cwd)
    const saved = this.saved()
    const fresh = names.filter((n) => !disk.has(n) && !saved.has(n))
    if (!fresh.length) return
    for (const n of fresh) saved.add(n)
    this.write([...saved].sort())
  }

  private refresh(cwd: string): void {
    const at = this.plugins.get(cwd)?.at
    if (this.reading.has(cwd) || (at !== undefined && this.now() - at < FRESH_MS)) return
    this.reading.add(cwd)
    this.src
      .roster(cwd)
      .then((r) => this.plugins.set(cwd, { names: pluginSkillNames(r), at: this.now() }))
      .catch((err: unknown) => log.warn(`plugin skills not read: ${err instanceof Error ? err.message : String(err)}`))
      .finally(() => this.reading.delete(cwd))
  }

  private saved(): Set<string> {
    this.reported ??= new Set(this.load())
    return this.reported
  }

  private load(): string[] {
    if (!this.src.file) return []
    try {
      const raw = JSON.parse(readFileSync(this.src.file, 'utf8')) as { skills?: unknown }
      return Array.isArray(raw.skills) ? raw.skills.filter((n): n is string => typeof n === 'string') : []
    } catch {
      return []
    }
  }

  private write(skills: string[]): void {
    if (!this.src.file) return
    try {
      mkdirSync(dirname(this.src.file), { recursive: true })
      atomicWriteSync(this.src.file, JSON.stringify({ skills }))
    } catch (err) {
      log.warn(`skills not saved: ${err instanceof Error ? err.message : String(err)}`)
    }
  }
}
