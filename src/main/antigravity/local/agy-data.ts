// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createHash } from 'node:crypto'
import { closeSync, existsSync, openSync, readdirSync, readSync, statSync } from 'node:fs'
import { readdir, readFile, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import type { EngineSkill } from '@shared/protocol'
import { logger } from '../../platform/logger'
import { skillsIn } from '../acp/workspace-skills'

const log = logger('antigravity/local')

export function agyDataDir(home: string, env: NodeJS.ProcessEnv, devOverrides: boolean): string {
  const override = devOverrides ? env.CCUI_AGY_DATA : undefined
  return override || join(home, '.gemini', 'antigravity-cli')
}

export const summariesFile = (dataDir: string): string => join(dataDir, 'conversation_summaries.db')
export const conversationsDir = (dataDir: string): string => join(dataDir, 'conversations')
export const conversationFile = (dataDir: string, agyId: string): string => join(conversationsDir(dataDir), `${agyId}.db`)

export async function agyGlobalSkills(dataDir: string): Promise<EngineSkill[]> {
  const home = dirname(dataDir)
  const dirs = [join(home, 'config', 'skills'), join(dataDir, 'skills'), join(home, 'skills')]
  return (await Promise.all(dirs.map((dir) => skillsIn(dir, 'user')))).flat()
}

export interface AgyMcpServer {
  name: string
  transport: 'stdio' | 'http'
  runs?: { command: string; args?: string[] } | { url: string }
  disabled: boolean
}

export const agyMcpConfigFile = (dataDir: string): string => join(dirname(dataDir), 'config', 'mcp_config.json')

export const agyMcpConfigStamp = (dataDir: string): string => changeStamp(agyMcpConfigFile(dataDir))

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function address(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  try {
    const url = new URL(raw)
    return /^https?:$/.test(url.protocol) ? `${url.origin}${url.pathname}` : undefined
  } catch {
    return undefined
  }
}

function agyMcpServer(name: string, entry: Record<string, unknown>): AgyMcpServer | undefined {
  const disabled = entry.disabled === true
  if (typeof entry.command === 'string') {
    const args = Array.isArray(entry.args) ? entry.args.filter((a): a is string => typeof a === 'string') : []
    return { name, transport: 'stdio', runs: { command: entry.command, ...(args.length ? { args } : {}) }, disabled }
  }
  const remote = entry.serverUrl ?? entry.url
  if (typeof remote !== 'string') return undefined
  const url = address(remote)
  return { name, transport: 'http', ...(url ? { runs: { url } } : {}), disabled }
}

async function mcpEntries(dataDir: string): Promise<Array<[string, unknown]> | undefined> {
  const file = agyMcpConfigFile(dataDir)
  let text: string
  try {
    text = await readFile(file, 'utf8')
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return []
    log.warn(`read of ${file} failed: ${err instanceof Error ? err.message : String(err)}`)
    return undefined
  }
  if (!text.trim()) return []
  let config: unknown
  try {
    config = JSON.parse(text)
  } catch {
    log.warn(`${file} is not JSON`)
    return undefined
  }
  if (!isRecord(config)) return undefined
  const servers = config.mcpServers ?? {}
  return isRecord(servers) ? Object.entries(servers) : undefined
}

const serverOf = ([name, entry]: [string, unknown]): AgyMcpServer[] => {
  const server = isRecord(entry) ? agyMcpServer(name, entry) : undefined
  return server ? [server] : []
}

export async function agyMcpServers(dataDir: string): Promise<AgyMcpServer[] | undefined> {
  return (await mcpEntries(dataDir))?.flatMap(serverOf)
}

export type AgyMcpEntry = { name: string; stamp: string }

const mcpToolsDir = (dataDir: string): string => join(dataDir, 'mcp')
const FOLDER_NAME = /^[^./\\][^/\\]*$/

export async function agyMcpSwitchedOn(dataDir: string): Promise<AgyMcpEntry[]> {
  if (!existsSync(mcpToolsDir(dataDir))) return []
  const on = ((await mcpEntries(dataDir)) ?? []).filter((e) => FOLDER_NAME.test(e[0]) && serverOf(e).some((s) => !s.disabled))
  return on.map(([name, entry]) => ({ name, stamp: createHash('sha256').update(JSON.stringify(entry)).digest('hex') }))
}

export async function agyMcpRefreshedAt(dataDir: string, server: string): Promise<number> {
  const dir = join(mcpToolsDir(dataDir), server)
  const files = await readdir(dir).catch(() => [])
  const times = await Promise.all([dir, ...files.map((f) => join(dir, f))].map((f) => stat(f).then((s) => s.mtimeMs, () => 0)))
  return Math.max(...times)
}

export interface AgyMarketPlugin {
  name: string
  displayName?: string
  version?: string
  description?: string
  author?: string
  url?: string
}

export interface AgyMarketplace {
  name: string
  plugins: AgyMarketPlugin[]
  renames: Record<string, string>
}

const marketDirs = (dataDir: string): string[] => [join(dataDir, 'cache', 'marketplaces'), join(dirname(dataDir), 'antigravity', 'cache', 'marketplaces')]

const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v : undefined)

function webLink(v: unknown): string | undefined {
  const raw = isRecord(v) ? v.url : v
  if (typeof raw !== 'string') return undefined
  try {
    return /^https?:$/.test(new URL(raw).protocol) ? raw : undefined
  } catch {
    return undefined
  }
}

function marketPlugin(v: unknown): AgyMarketPlugin[] {
  if (!isRecord(v)) return []
  const name = str(v.name)
  if (!name) return []
  const author = isRecord(v.author) ? str(v.author.name) : str(v.author)
  const url = webLink(v.homepage) ?? webLink(v.repository)
  const fields = { displayName: str(v.displayName), version: str(v.version), description: str(v.description), author, url }
  return [{ name, ...Object.fromEntries(Object.entries(fields).filter(([, f]) => f !== undefined)) }]
}

function parseMarketplace(folder: string, raw: unknown): AgyMarketplace | undefined {
  if (!isRecord(raw) || !Array.isArray(raw.plugins)) return undefined
  const ext = isRecord(raw.extensions) ? raw.extensions['com.google.antigravity'] : undefined
  const renames = isRecord(ext) && isRecord(ext.renames) ? ext.renames : {}
  return {
    name: str(raw.name) ?? folder,
    plugins: raw.plugins.flatMap(marketPlugin),
    renames: Object.fromEntries(Object.entries(renames).filter((e): e is [string, string] => typeof e[1] === 'string'))
  }
}

async function folders(dir: string): Promise<string[]> {
  try {
    return (await readdir(dir, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name)
  } catch {
    return []
  }
}

async function marketplaceIn(folder: string, dirs: string[]): Promise<AgyMarketplace | undefined> {
  for (const dir of dirs) {
    const file = join(dir, folder, 'marketplace.json')
    let text: string
    try {
      text = await readFile(file, 'utf8')
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') continue
      log.warn(`read of ${file} failed: ${err instanceof Error ? err.message : String(err)}`)
      return undefined
    }
    try {
      const market = parseMarketplace(folder, JSON.parse(text))
      if (!market) log.warn(`${file} lists no plugins`)
      return market
    } catch {
      log.warn(`${file} is not JSON`)
      return undefined
    }
  }
  return undefined
}

export async function agyMarketplaces(dataDir: string): Promise<AgyMarketplace[]> {
  const dirs = marketDirs(dataDir)
  const names = [...new Set((await Promise.all(dirs.map(folders))).flat())].sort()
  return (await Promise.all(names.map((n) => marketplaceIn(n, dirs)))).flatMap((m) => (m ? [m] : []))
}

const APP_DIR = /^[\w-][\w.-]*$/

export function appConversationFile(dataDir: string, appDir: string, agyId: string): string | undefined {
  return APP_DIR.test(appDir) ? conversationFile(join(dirname(dataDir), appDir), agyId) : undefined
}

function source(file: string): string | URL {
  if (existsSync(`${file}-wal`)) return file
  const url = pathToFileURL(file)
  url.searchParams.set('immutable', '1')
  return url
}

export function readDb<T>(file: string, read: (db: DatabaseSync) => T, fallback: T): T {
  if (!existsSync(file)) return fallback
  const from = source(file)
  let db: DatabaseSync | undefined
  try {
    db = new DatabaseSync(from, { readOnly: true })
    return read(db)
  } catch (err) {
    log.warn(`read of ${file} failed: ${err instanceof Error ? err.message : String(err)}`)
    return fallback
  } finally {
    db?.close()
  }
}

export function changeStamp(file: string): string {
  const at = (f: string): number => (existsSync(f) ? statSync(f).mtimeMs : 0)
  return `${at(file)}:${at(`${file}-wal`)}`
}

const RUN_LOG = /^(?:acp-worker|acp-server|acp-login|cli)-(\d{8}_\d{6})/
const SIGNED_IN = /applyAuthResult: email=([^\s,]+@[^\s,]+)/g
const LOG_HEAD_BYTES = 256 * 1024
const LOG_LOOK_BACK = 10

export function agyAccountEmail(dataDir: string): string | undefined {
  const dir = join(dataDir, 'log')
  let names: string[]
  try {
    names = readdirSync(dir)
  } catch {
    return undefined
  }
  const newest = names
    .flatMap((name) => {
      const stamp = RUN_LOG.exec(name)?.[1]
      return stamp ? [{ name, stamp }] : []
    })
    .sort((a, b) => b.stamp.localeCompare(a.stamp))
    .slice(0, LOG_LOOK_BACK)
  for (const { name } of newest) {
    const email = signedInAs(join(dir, name))
    if (email) return email
  }
  return undefined
}

function signedInAs(file: string): string | undefined {
  let fd: number | undefined
  try {
    fd = openSync(file, 'r')
    const head = Buffer.alloc(LOG_HEAD_BYTES)
    const got = readSync(fd, head, 0, LOG_HEAD_BYTES, 0)
    return [...head.toString('utf8', 0, got).matchAll(SIGNED_IN)].pop()?.[1]
  } catch {
    return undefined
  } finally {
    if (fd !== undefined) closeSync(fd)
  }
}
