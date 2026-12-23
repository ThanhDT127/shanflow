// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { readdir } from 'fs/promises'
import type { SmartRunFolder } from '@shared/protocol'

const PROJECT_FILES = [
  'package.json',
  'Cargo.toml',
  'go.mod',
  'pyproject.toml',
  'pom.xml',
  'build.gradle',
  'build.gradle.kts',
  'Gemfile',
  'composer.json',
  'deno.json',
  'Makefile'
]

const SKIPPED = new Set(['node_modules', 'vendor', 'target', 'dist', 'build', 'out'])

export async function projectFolders(root: string): Promise<SmartRunFolder[]> {
  const dirs = await readdir(root, { withFileTypes: true }).catch(() => [])
  const found = await Promise.all(
    dirs
      .filter((d) => d.isDirectory() && !d.name.startsWith('.') && !SKIPPED.has(d.name))
      .map(async (d) => {
        const names = new Set(await readdir(`${root}/${d.name}`).catch(() => []))
        const file = PROJECT_FILES.find((f) => names.has(f))
        return file ? { name: d.name, file } : null
      })
  )
  return found.filter((f): f is SmartRunFolder => !!f).sort((a, b) => a.name.localeCompare(b.name))
}
