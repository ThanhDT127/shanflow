// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { statSync } from 'fs'
import { homedir } from 'os'
import { dirname, join, sep } from 'path'
import type { ScaffoldKind } from '@shared/protocol'
import { canonicalPath } from '../allowed-root'

const FOLDER: Record<ScaffoldKind, string> = { command: 'commands', agent: 'agents', hook: '' }

const repoDir = (projectPath: string, kind: ScaffoldKind): string => join(canonicalPath(projectPath), '.claude', FOLDER[kind])
const homeDir = (home: string, kind: ScaffoldKind): string => canonicalPath(join(home, '.claude', FOLDER[kind]))

export function removableConfigFile(path: string, projectPath: string, home: string = homedir()): boolean {
  if (!path.endsWith('.md')) return false
  const real = canonicalPath(path)
  const dirs = (['command', 'agent'] as const).flatMap((k) => [repoDir(projectPath, k), homeDir(home, k)])
  if (!dirs.some((d) => real.startsWith(d + sep))) return false
  return statSync(real, { throwIfNoEntry: false })?.isFile() ?? false
}

export function repoConfigDirLinked(projectPath: string, kind: ScaffoldKind): boolean {
  return canonicalPath(join(projectPath, '.claude', FOLDER[kind])) !== repoDir(projectPath, kind)
}

const CODEX_FILE = /^(.*)[\\/]\.codex[\\/](?:config\.toml|agents[\\/][^\\/]+\.toml)$/

export function codexConfigFile(path: string, projectPath: string, codexHome: string): boolean {
  if (path.split(/[\\/]/).includes('..')) return false
  if (path === join(codexHome, 'config.toml') || (dirname(path) === join(codexHome, 'agents') && path.endsWith('.toml'))) return true
  const base = CODEX_FILE.exec(path)?.[1]
  return base !== undefined && (projectPath === base || projectPath.startsWith(base + sep))
}
