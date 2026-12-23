// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { BOARD_SERVER, BROWSER_SERVER, CHROME_EXT_SERVER, CODEX_BUS_SERVER, COMPUTER_SERVER, DIAGRAM_APP_SERVER, TERMINAL_SERVER } from '../app-mcp-names'
import { logger } from '../platform/logger'
import type { AppToolEndpoint, AppToolHost, AppToolLease, AppToolReply, AppToolServer, TurnAppToolFlags } from '../ports'
import { EarlyCalls } from './early-calls'
import type { McpServerSpec, ToolRef } from './step-types'

const log = logger('antigravity/app-tools')

export class AgyAppTools {
  private readonly leases = new Map<string, Promise<AppToolLease | undefined>>()
  private readonly ready = new Map<string, AppToolLease>()
  private readonly early = new Map<string, EarlyCalls>()

  public constructor(private readonly host: AppToolHost | undefined) {}

  public async servers(sessionId: string, flags: Pick<TurnAppToolFlags, 'nextStepsOff' | 'chromeExtension' | 'board'>): Promise<McpServerSpec[]> {
    const lease = await this.lease(sessionId)
    if (!lease) return []
    lease.hide(flags.nextStepsOff ? ['update_plan', 'wrap_up'] : ['update_plan'])
    const named = (name: string, endpoint: AppToolEndpoint | undefined): McpServerSpec[] =>
      endpoint ? [{ name, url: endpoint.url, headers: { ...endpoint.headers } }] : []
    return [
      ...named(CODEX_BUS_SERVER, lease.endpoint),
      ...named(BROWSER_SERVER, lease.endpointFor(BROWSER_SERVER)),
      ...named(TERMINAL_SERVER, lease.endpointFor(TERMINAL_SERVER)),
      ...named(DIAGRAM_APP_SERVER, lease.endpointFor(DIAGRAM_APP_SERVER)),
      ...named(COMPUTER_SERVER, lease.endpointFor(COMPUTER_SERVER)),
      ...(flags.chromeExtension ? named(CHROME_EXT_SERVER, lease.endpointFor(CHROME_EXT_SERVER)) : []),
      ...(flags.board ? named(BOARD_SERVER, lease.endpointFor(BOARD_SERVER)) : [])
    ]
  }

  public attach(sessionId: string, runId: string): () => void {
    const lease = this.ready.get(sessionId)
    lease?.attach(runId)
    return () => {
      lease?.detach(runId)
      this.early.get(sessionId)?.clear()
    }
  }

  public runEarly(sessionId: string, servers: readonly AppToolServer[], tool: ToolRef, signal: AbortSignal): Promise<string | AppToolReply> | undefined {
    return this.earlyOf(sessionId).run(sessionId, servers, tool, signal)
  }

  public dropSession(sessionId: string): void {
    this.early.get(sessionId)?.clear()
    this.early.delete(sessionId)
    this.ready.get(sessionId)?.revoke()
    this.ready.delete(sessionId)
    this.leases.delete(sessionId)
    this.host?.revokeSession(sessionId)
  }

  private earlyOf(sessionId: string): EarlyCalls {
    let calls = this.early.get(sessionId)
    if (!calls) {
      calls = new EarlyCalls()
      this.early.set(sessionId, calls)
    }
    return calls
  }

  private lease(sessionId: string): Promise<AppToolLease | undefined> {
    let lease = this.leases.get(sessionId)
    if (!lease) {
      lease = (this.host?.lease(sessionId) ?? Promise.resolve(undefined))
        .then((l) => {
          l?.admit(() => true)
          const early = this.earlyOf(sessionId)
          l?.early((server, tool, args) => early.take(server, tool, args))
          if (l) this.ready.set(sessionId, l)
          return l
        })
        .catch((err: unknown) => {
          log.warn(`no app tools for ${sessionId.slice(0, 8)}: ${err instanceof Error ? err.message : String(err)}`)
          this.leases.delete(sessionId)
          return undefined
        })
      this.leases.set(sessionId, lease)
    }
    return lease
  }
}
