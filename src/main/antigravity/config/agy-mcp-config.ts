// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { existsSync, lstatSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import type { McpServerConfig } from '@shared/protocol'
import { atomicWriteSync } from '../../platform/atomic-write'
import type { EngineMcpConfig } from '../../ports'
import { agyMcpConfigFile } from '../local/agy-data'

type Json = Record<string, unknown>

const isRecord = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)
const isLink = (path: string): boolean => lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink() ?? false

const FORM_KEYS = ['command', 'args', 'env', 'serverUrl', 'url', 'headers']

function readConfig(file: string): Json {
  if (!existsSync(file)) return {}
  const text = readFileSync(file, 'utf8')
  if (!text.trim()) return {}
  let config: unknown
  try {
    config = JSON.parse(text)
  } catch {
    throw new Error('Antigravity’s mcp_config.json isn’t valid JSON. Fix it in Antigravity first.')
  }
  if (!isRecord(config) || (config.mcpServers !== undefined && !isRecord(config.mcpServers)))
    throw new Error('Antigravity’s mcp_config.json isn’t an MCP config. Fix it in Antigravity first.')
  return config
}

const serversOf = (config: Json): Json => (isRecord(config.mcpServers) ? config.mcpServers : {})

function toConfig(entry: Json): McpServerConfig | undefined {
  const strings = (v: unknown): Record<string, string> | undefined =>
    isRecord(v) ? Object.fromEntries(Object.entries(v).filter((e): e is [string, string] => typeof e[1] === 'string')) : undefined
  if (typeof entry.command === 'string') {
    const args = Array.isArray(entry.args) ? entry.args.filter((a): a is string => typeof a === 'string') : []
    const env = strings(entry.env)
    return { type: 'stdio', command: entry.command, ...(args.length ? { args } : {}), ...(env && Object.keys(env).length ? { env } : {}) }
  }
  const url = entry.serverUrl ?? entry.url
  if (typeof url !== 'string') return undefined
  const headers = strings(entry.headers)
  return { type: 'http', url, ...(headers && Object.keys(headers).length ? { headers } : {}) }
}

function toEntry(config: McpServerConfig, old: Json | undefined): Json {
  const kept = Object.fromEntries(Object.entries(old ?? {}).filter(([key]) => !FORM_KEYS.includes(key)))
  if (config.type === 'stdio')
    return {
      command: config.command,
      ...(config.args?.length ? { args: config.args } : {}),
      ...(config.env && Object.keys(config.env).length ? { env: config.env } : {}),
      ...kept
    }
  const urlKey = old && typeof old.url === 'string' && old.serverUrl === undefined ? 'url' : 'serverUrl'
  return { [urlKey]: config.url, ...(config.headers && Object.keys(config.headers).length ? { headers: config.headers } : {}), ...kept }
}

function placed(servers: Json, name: string, entry: Json, before: string | undefined): Json {
  if (before === undefined || !(before in servers)) return { ...servers, [name]: entry }
  return Object.fromEntries(Object.entries(servers).map(([key, value]) => (key === before ? [name, entry] : [key, value])))
}

export class AgyMcpConfig implements EngineMcpConfig {
  public constructor(private readonly dataDir: () => string) {}

  public async entry(name: string): Promise<McpServerConfig | undefined> {
    const entry = serversOf(readConfig(this.file()))[name]
    return isRecord(entry) ? toConfig(entry) : undefined
  }

  public async save(name: string, config: McpServerConfig, before?: string): Promise<void> {
    this.edit((servers) => {
      if (name !== before && name in servers) throw new Error(`Antigravity already has a server named “${name}”.`)
      const old = before !== undefined ? servers[before] : undefined
      return placed(servers, name, toEntry(config, isRecord(old) ? old : undefined), before)
    })
  }

  public async remove(name: string): Promise<void> {
    this.edit((servers) => Object.fromEntries(Object.entries(servers).filter(([key]) => key !== name)))
  }

  private file(): string {
    return agyMcpConfigFile(this.dataDir())
  }

  private edit(change: (servers: Json) => Json): void {
    const file = this.file()
    if (isLink(dirname(file)) || isLink(file)) throw new Error('Antigravity’s mcp_config.json is a link; ShanFlow won’t write through it.')
    const config = readConfig(file)
    const servers = serversOf(config)
    const changed = change(servers)
    if (JSON.stringify(changed) === JSON.stringify(servers)) return
    mkdirSync(dirname(file), { recursive: true })
    atomicWriteSync(file, `${JSON.stringify({ ...config, mcpServers: changed }, null, 2)}\n`)
  }
}
