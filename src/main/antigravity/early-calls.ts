// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { z } from 'zod'
import { CODEX_BUS_SERVER, MESSAGE_BUS_SERVER } from '../app-mcp-names'
import type { AppToolReply, AppToolServer } from '../ports'
import type { ToolRef } from './step-types'

const WAITING = new Set(['start_session', 'send_message_to_session', 'save_schedule', 'delete_schedule'])

function keyOf(server: string, tool: string, args: unknown): string {
  return JSON.stringify([server, tool, sorted(args)])
}

function sorted(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sorted)
  if (v === null || typeof v !== 'object') return v
  return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted((v as Record<string, unknown>)[k])]))
}

export class EarlyCalls {
  private readonly held = new Map<string, Promise<string | AppToolReply>[]>()

  public run(sessionId: string, servers: readonly AppToolServer[], tool: ToolRef, signal: AbortSignal): Promise<string | AppToolReply> | undefined {
    if (tool.serverName !== CODEX_BUS_SERVER || !WAITING.has(tool.name)) return undefined
    const server = servers.find((s) => s.name === MESSAGE_BUS_SERVER)
    const def = server?.tools.find((t) => t.name === tool.name)
    if (!server || !def) return undefined
    const parsed = z.object(def.shape).safeParse(tool.args)
    if (!parsed.success) return undefined
    const result = server.call(sessionId, tool.name, parsed.data, signal)
    const key = keyOf(server.name, tool.name, parsed.data)
    this.held.set(key, [...(this.held.get(key) ?? []), result])
    return result
  }

  public take(server: string, tool: string, args: Readonly<Record<string, unknown>>): Promise<string | AppToolReply> | undefined {
    const key = keyOf(server, tool, args)
    const queue = this.held.get(key)
    const next = queue?.shift()
    if (queue && !queue.length) this.held.delete(key)
    return next
  }

  public clear(): void {
    this.held.clear()
  }
}
