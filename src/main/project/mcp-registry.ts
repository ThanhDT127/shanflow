// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { McpCatalogEntry } from '@shared/protocol'
import { isActive, toCatalogEntry, type RegistryItem } from './mcp-registry-map'

const BASE = 'https://registry.modelcontextprotocol.io/v0.1/servers'
const TIMEOUT_MS = 8000
const CACHE_MS = 10 * 60_000
export const MIN_SEARCH = 3
const SEARCH_LIMIT = 30

export const START_NAMES = [
  'io.github.github/github-mcp-server',
  'com.notion/mcp',
  'app.linear/linear',
  'io.github.getsentry/sentry-mcp',
  'io.github.upstash/context7',
  'io.github.microsoft/playwright-mcp',
  'com.atlassian/atlassian-mcp-server',
  'com.stripe/mcp',
  'com.figma.mcp/mcp',
  'com.supabase/mcp'
]

export type RegistryFetch = (url: string, init: { signal: AbortSignal }) => Promise<Pick<Response, 'ok' | 'status' | 'json'>>

const entriesOf = (items: RegistryItem[]): McpCatalogEntry[] =>
  items.flatMap((item) => {
    const entry = isActive(item) ? toCatalogEntry(item.server) : null
    return entry ? [entry] : []
  })

const matches = (e: McpCatalogEntry, q: string): boolean => e.name.toLowerCase().includes(q) || e.id.toLowerCase().includes(q)

export class McpRegistry {
  private readonly cache = new Map<string, { at: number; entries: Promise<McpCatalogEntry[]> }>()

  public constructor(
    private readonly fetch: RegistryFetch,
    private readonly now: () => number = Date.now
  ) {}

  public async list(query?: string): Promise<McpCatalogEntry[]> {
    const q = query?.trim().toLowerCase() ?? ''
    if (q.length >= MIN_SEARCH) return this.cached(q, () => this.search(q))
    const start = await this.cached('', () => this.start())
    return q ? start.filter((e) => matches(e, q)) : start
  }

  private cached(key: string, load: () => Promise<McpCatalogEntry[]>): Promise<McpCatalogEntry[]> {
    const hit = this.cache.get(key)
    if (hit && this.now() - hit.at < CACHE_MS) return hit.entries
    const entries = load()
    this.cache.set(key, { at: this.now(), entries })
    entries.catch(() => this.cache.get(key)?.entries === entries && this.cache.delete(key))
    return entries
  }

  private async get(url: string): Promise<unknown> {
    const res = await this.fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!res.ok) throw new Error(`MCP Registry answered ${res.status}`)
    return res.json()
  }

  private async search(q: string): Promise<McpCatalogEntry[]> {
    const params = new URLSearchParams({ search: q, version: 'latest', limit: String(SEARCH_LIMIT) })
    const body = (await this.get(`${BASE}?${params}`)) as { servers?: RegistryItem[] }
    return entriesOf(body.servers ?? [])
  }

  private async start(): Promise<McpCatalogEntry[]> {
    const settled = await Promise.allSettled(
      START_NAMES.map((n) => this.get(`${BASE}/${encodeURIComponent(n)}/versions/latest`) as Promise<RegistryItem>)
    )
    const items = settled.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
    if (!items.length) throw (settled[0] as PromiseRejectedResult).reason
    return entriesOf(items)
  }
}
