// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ConfigEntry, ConfigHook, ConfigScope, HooksAndCommands } from '@shared/protocol'

export type HookKind = 'hooks' | 'commands' | 'agents'

export const KINDS: readonly HookKind[] = ['hooks', 'commands', 'agents']

export function shortPath(file: string, projectPath: string, home: string): string {
  const under = (root: string): string | undefined => (root && (file.startsWith(`${root}/`) || file.startsWith(`${root}\\`)) ? file.slice(root.length + 1) : undefined)
  const inProject = under(projectPath)
  if (inProject !== undefined) return inProject
  const inHome = under(home)
  return inHome !== undefined ? `~/${inHome}` : file
}

export type Where =
  | { kind: 'off' | 'untrusted' | 'managed' | 'plugin' | 'project' | 'local' | 'user'; plugin?: string }
  | null

export function whereOf(row: ConfigHook | ConfigEntry, scope: ConfigScope): Where {
  if ('off' in row && row.off) return { kind: 'off' }
  if ('untrusted' in row && row.untrusted) return { kind: 'untrusted', plugin: row.plugin ?? '' }
  if (row.origin === 'managed') return { kind: 'managed' }
  if (row.origin === 'plugin') return { kind: 'plugin', plugin: row.plugin ?? '' }
  if (scope === 'app') return null
  return { kind: row.origin }
}

const hay = (row: ConfigHook | ConfigEntry): string =>
  ('event' in row ? [row.event, row.matcher, row.command] : [row.name, row.description]).concat(row.plugin ?? '').join(' ').toLowerCase()

export function filtered(data: HooksAndCommands, q: string): HooksAndCommands {
  const needle = q.trim().toLowerCase()
  if (!needle) return data
  const keep = <T extends ConfigHook | ConfigEntry>(rows: T[]): T[] => rows.filter((r) => hay(r).includes(needle))
  return { hooks: keep(data.hooks), commands: keep(data.commands), agents: keep(data.agents) }
}

export const total = (d: HooksAndCommands): number => d.hooks.length + d.commands.length + d.agents.length
