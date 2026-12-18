// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Dirent } from 'fs'
import { readdir, readFile } from 'fs/promises'
import { basename, join } from 'path'
import type { ConfigEntry, HooksAndCommands, PluginPart, PluginPartKind } from '@shared/protocol'
import { hookRows } from '@shared/config-hooks'
import { frontmatterField, skillDescription } from '@shared/skill-frontmatter'

type Manifest = Record<string, unknown>

async function json(path: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch {
    return undefined
  }
}

async function entries(dir: string): Promise<Dirent[]> {
  try {
    return await readdir(dir, { withFileTypes: true })
  } catch {
    return []
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const pathsOf = (v: unknown): string[] => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.filter((p): p is string => typeof p === 'string') : [])
const unique = (names: string[]): string[] => [...new Set(names)]

interface Found {
  name: string
  file: string
}

async function markdownFiles(root: string, folders: string[]): Promise<Found[]> {
  const found = await Promise.all(
    folders.map(async (folder) => {
      const at = join(root, folder)
      if (at.endsWith('.md')) return [{ name: basename(at, '.md'), file: at }]
      return (await entries(at)).filter((e) => e.isFile() && e.name.endsWith('.md')).map((e) => ({ name: basename(e.name, '.md'), file: join(at, e.name) }))
    })
  )
  return found.flat()
}

async function skillFolders(root: string, folders: string[]): Promise<Found[]> {
  const found = await Promise.all(
    folders.map(async (folder) => (await entries(join(root, folder))).filter((e) => e.isDirectory()).map((e) => ({ name: e.name, file: join(root, folder, e.name, 'SKILL.md') })))
  )
  return found.flat()
}

const namesOf = (found: Found[]): string[] => unique(found.map((f) => f.name))

async function skillParts(found: Found[]): Promise<PluginPart[]> {
  const first = found.filter((f, i) => found.findIndex((g) => g.name === f.name) === i)
  return Promise.all(
    first.map(async ({ name, file }): Promise<PluginPart> => {
      const description = skillDescription(await readFile(file, 'utf8').catch(() => ''))
      return { kind: 'skills', name, ...(description ? { description } : {}) }
    })
  )
}

function hookParts(config: unknown): PluginPart[] {
  const events = isRecord(config) && isRecord(config.hooks) ? config.hooks : {}
  return Object.entries(events).flatMap(([event, groups]) =>
    (Array.isArray(groups) ? groups : []).map((g): PluginPart => ({
      kind: 'hooks',
      name: event,
      ...(isRecord(g) && typeof g.matcher === 'string' && g.matcher ? { detail: g.matcher } : {})
    }))
  )
}

async function hookConfigs(root: string, declared: unknown): Promise<Array<{ config: unknown; file: string }>> {
  const manifest = join(root, '.claude-plugin', 'plugin.json')
  const files = isRecord(declared) ? [] : unique(['hooks/hooks.json', ...pathsOf(declared)]).map((f) => join(root, f))
  const read = await Promise.all(files.map(async (file) => ({ config: await json(file), file })))
  return [...(isRecord(declared) ? [{ config: declared, file: manifest }] : []), ...read]
}

async function hooksOf(root: string, declared: unknown): Promise<PluginPart[]> {
  return (await hookConfigs(root, declared)).flatMap((c) => hookParts(c.config))
}

async function entryRows(found: Found[], plugin: string, command: boolean): Promise<ConfigEntry[]> {
  const once = found.filter((f, i) => found.findIndex((g) => g.file === f.file) === i)
  return Promise.all(
    once.map(async ({ name, file }): Promise<ConfigEntry> => {
      const text = await readFile(file, 'utf8').catch(() => '')
      return { name: command ? `/${name}` : (frontmatterField(text, 'name') ?? name), description: skillDescription(text), origin: 'plugin', file, plugin }
    })
  )
}

export async function claudePluginConfig(root: string, plugin: string): Promise<HooksAndCommands> {
  const manifest = ((await json(join(root, '.claude-plugin', 'plugin.json'))) ?? {}) as Manifest
  const [hooks, commands, agents] = await Promise.all([
    hookConfigs(root, manifest.hooks),
    markdownFiles(root, ['commands', ...pathsOf(manifest.commands)]),
    markdownFiles(root, ['agents', ...pathsOf(manifest.agents)])
  ])
  return {
    hooks: hooks.flatMap((h) => hookRows(h.config, 'plugin', h.file, plugin)),
    commands: await entryRows(commands, plugin, true),
    agents: await entryRows(agents, plugin, false)
  }
}

async function lspNames(root: string, declared: unknown): Promise<string[]> {
  const configs = isRecord(declared) ? [declared] : await Promise.all(['.lsp.json', ...pathsOf(declared)].map((f) => json(join(root, f))))
  return unique(configs.flatMap((c) => (isRecord(c) ? Object.keys(c) : [])))
}

const named = (kind: PluginPartKind, names: string[]): PluginPart[] => names.map((name) => ({ kind, name }))

export async function claudePluginFacts(root: string, mcpServers: string[]): Promise<{ parts: PluginPart[]; description?: string }> {
  const manifest = ((await json(join(root, '.claude-plugin', 'plugin.json'))) ?? {}) as Manifest
  const parts = await partsOf(root, manifest, mcpServers)
  return { parts, ...(typeof manifest.description === 'string' && manifest.description ? { description: manifest.description } : {}) }
}

async function partsOf(root: string, manifest: Manifest, mcpServers: string[]): Promise<PluginPart[]> {
  const [skills, commands, agents, hooks, lsp, styles] = await Promise.all([
    skillFolders(root, ['skills', ...pathsOf(manifest.skills)]),
    markdownFiles(root, ['commands', ...pathsOf(manifest.commands)]),
    markdownFiles(root, ['agents', ...pathsOf(manifest.agents)]),
    hooksOf(root, manifest.hooks),
    lspNames(root, manifest.lspServers),
    markdownFiles(root, ['output-styles', ...pathsOf(manifest.outputStyles)])
  ])
  return [
    ...(await skillParts([...skills, ...commands])),
    ...named('mcpServers', mcpServers),
    ...hooks,
    ...named('agents', namesOf(agents)),
    ...named('lspServers', lsp),
    ...named('outputStyles', namesOf(styles))
  ]
}
