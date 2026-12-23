// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { logger } from '../../platform/logger'
import { agyMcpRefreshedAt, agyMcpSwitchedOn, type AgyMcpEntry } from '../local/agy-data'
import type { AcpProcess } from './process'
import { sleep } from './stop'

export interface McpWaitTimings {
  limitMs: number
  pollMs: number
}

const TIMINGS: McpWaitTimings = { limitMs: 3_000, pollMs: 50 }
const log = logger('antigravity/mcp-wait')

type Watched = Pick<AcpProcess, 'startedAt' | 'alive'>

interface Missed {
  stamp: string
  refreshedAt: number
}

export class AgyMcpWait {
  private readonly missed = new Map<string, Missed>()

  public constructor(
    private readonly dataDir: () => string,
    private readonly timings: McpWaitTimings = TIMINGS
  ) {}

  public async settle(agy: Watched, sessionId: string): Promise<void> {
    const opened = Date.now()
    const servers = await agyMcpSwitchedOn(this.dataDir())
    if (!servers.length) return
    const hopeless = await Promise.all(servers.map((s) => this.stillMissing(s)))
    const expected = servers.filter((_, i) => !hopeless[i])
    const { ready, late } = await this.watch(agy, expected, opened)
    if (!agy.alive) return
    for (const { name } of ready) this.missed.delete(name)
    for (const { name, stamp, refreshedAt } of late) this.missed.set(name, { stamp, refreshedAt })
    const skipped = servers.filter((_, i) => hopeless[i])
    log.info(
      `[${sessionId.slice(0, 8)}] MCP servers: settled after ${Date.now() - opened} ms, ${ready.length} ready, ${late.length} missed, ${skipped.length} not waited for`,
      `ready: ${listed(ready.map((s) => `${s.name} (${s.ms} ms)`))}; missed: ${listed(late.map((s) => s.name))}; missed before: ${listed(skipped.map((s) => s.name))}`
    )
  }

  private async watch(agy: Watched, expected: AgyMcpEntry[], opened: number): Promise<{ ready: Array<{ name: string; ms: number }>; late: Array<AgyMcpEntry & Missed> }> {
    const ready: Array<{ name: string; ms: number }> = []
    let late = expected.map((s) => ({ ...s, refreshedAt: 0 }))
    while (late.length && agy.alive) {
      const over = Date.now() - opened >= this.timings.limitMs
      const looked = await Promise.all(late.map(async (s) => ({ ...s, before: s.refreshedAt, refreshedAt: await this.refreshedAt(s.name) })))
      const isReady = (s: (typeof looked)[number]): boolean => s.refreshedAt >= agy.startedAt && (over || s.refreshedAt === s.before)
      ready.push(...looked.filter(isReady).map(({ name }) => ({ name, ms: Date.now() - opened })))
      late = looked.filter((s) => !isReady(s))
      if (over) break
      if (late.length) await sleep(Math.min(this.timings.pollMs, Math.max(0, opened + this.timings.limitMs - Date.now())))
    }
    return { ready, late }
  }

  private async stillMissing({ name, stamp }: AgyMcpEntry): Promise<boolean> {
    const missed = this.missed.get(name)
    return missed?.stamp === stamp && (await this.refreshedAt(name)) <= missed.refreshedAt
  }

  private refreshedAt(name: string): Promise<number> {
    return agyMcpRefreshedAt(this.dataDir(), name)
  }
}

const listed = (names: string[]): string => names.join(', ') || 'none'
