// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { McpServerConfig } from '@shared/protocol'
import { logger } from '../../platform/logger'
import type { EngineMcpConfig } from '../../ports'
import { isRecord } from '../approval-facts'
import type { JsonValue } from '../server/protocol/serde_json/JsonValue'
import type { RpcConnection } from '../server/rpc'
import { KEY_SEGMENT } from './config-write'
import { serverTables } from './status-map'

type Json = Record<string, unknown>

const log = logger('codex/mcp-servers')

const STDIO_KEYS = ['command', 'args', 'env', 'env_vars', 'cwd']
const HTTP_KEYS = ['url', 'bearer_token', 'bearer_token_env_var', 'http_headers', 'env_http_headers', 'http_headers_helper', 'http_headers_helper_env_vars']
const DROPPED = { stdio: [...HTTP_KEYS, 'command', 'args', 'env'], http: [...STDIO_KEYS, 'url', 'http_headers'] }

function checkName(name: string): string {
  if (!KEY_SEGMENT.test(name)) throw new Error('A Codex server name can use only letters, digits, - and _.')
  return name
}

const strings = (v: unknown): Record<string, string> | undefined =>
  isRecord(v) ? Object.fromEntries(Object.entries(v).filter((e): e is [string, string] => typeof e[1] === 'string')) : undefined
const some = <T extends object>(key: string, v: T | undefined): Json => (v && Object.keys(v).length ? { [key]: v } : {})

function toConfig(entry: Json): McpServerConfig | undefined {
  if (typeof entry.command === 'string') {
    const args = Array.isArray(entry.args) ? entry.args.filter((a): a is string => typeof a === 'string') : []
    return { type: 'stdio', command: entry.command, ...some('args', args), ...some('env', strings(entry.env)) }
  }
  if (typeof entry.url !== 'string') return undefined
  return { type: 'http', url: entry.url, ...some('headers', strings(entry.http_headers)) }
}

function toEntry(config: McpServerConfig, old: Json | undefined): Json {
  const type = config.type
  if (type === 'sse') throw new Error('Codex connects to stdio and Streamable HTTP servers, not SSE.')
  const kept = Object.entries(old ?? {}).filter(([key]) => !DROPPED[type].includes(key))
  if (config.type === 'stdio')
    return { command: config.command, ...some('args', config.args), ...some('env', config.env), ...Object.fromEntries(kept) }
  return { url: config.url, ...some('http_headers', config.headers), ...Object.fromEntries(kept) }
}

async function userServers(rpc: RpcConnection): Promise<Json> {
  const { layers } = await rpc.request('config/read', { includeLayers: true })
  return serverTables(layers?.find((l) => l.name.type === 'user')?.config)
}

const write = (rpc: RpcConnection, name: string, value: Json | null): Promise<unknown> =>
  rpc.request('config/value/write', { keyPath: `mcp_servers.${checkName(name)}`, value: value as JsonValue, mergeStrategy: 'replace', filePath: null, expectedVersion: null })

export class CodexMcpServers implements EngineMcpConfig {
  public constructor(private readonly rpc: () => Promise<RpcConnection>) {}

  public async entry(name: string): Promise<McpServerConfig | undefined> {
    const entry = (await userServers(await this.rpc()))[name]
    return isRecord(entry) ? toConfig(entry) : undefined
  }

  public async save(name: string, config: McpServerConfig, before?: string): Promise<void> {
    checkName(name)
    const rpc = await this.rpc()
    const servers = await userServers(rpc)
    if (name !== before && name in servers) throw new Error(`Codex already has a server named “${name}”.`)
    const old = before !== undefined ? servers[before] : undefined
    await write(rpc, name, toEntry(config, isRecord(old) ? old : undefined))
    if (before !== undefined && before !== name) await write(rpc, before, null)
    await this.reload(rpc)
  }

  public async remove(name: string): Promise<void> {
    const rpc = await this.rpc()
    await write(rpc, name, null)
    await this.reload(rpc)
  }

  private async reload(rpc: RpcConnection): Promise<void> {
    await rpc.request('config/mcpServer/reload', undefined).catch((err: unknown) => log.warn(`config/mcpServer/reload failed: ${err instanceof Error ? err.message : String(err)}`))
  }
}
