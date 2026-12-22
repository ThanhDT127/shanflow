// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { McpAuthOutcome, McpServerStatus } from '@shared/protocol'
import { mcpCliCommand } from '@shared/mcp'
import type { ExternalUrlOpener, McpAuthStart } from '../ports'
import { withTimeout } from '../platform/with-timeout'
import { logger } from '../platform/logger'
import type { McpProjectHandles, McpRuntime } from './mcp-project-handles'

export interface SignInWait {
  totalMs: number
  pollMs: number
}

const SIGN_IN_WAIT: SignInWait = { totalMs: 305_000, pollMs: 1_000 }
const RECONNECT_TIMEOUT_MS = 10_000
const STATUS_TIMEOUT_MS = 3_000

const log = logger('mcp/sign-in')
const step = (name: string, what: string): void => log.info('sign-in ' + name + ': ' + what)

const delay = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
const failed = (e: unknown): McpAuthOutcome => ({ kind: 'failed', error: e instanceof Error ? e.message : String(e) })

const QUERY = new RegExp('\\?\\S*', 'g')
const noQuery = (text: string): string => text.replace(QUERY, '?…')

function redirectPort(url: string): string {
  try {
    return new URL(new URL(url).searchParams.get('redirect_uri') ?? '').port || 'none'
  } catch {
    return 'none'
  }
}

function outcomeText(out: McpAuthOutcome): string {
  if (out.kind === 'signed-in') return 'connected'
  if (out.kind === 'use-terminal') return 'handed to the terminal'
  if (out.kind === 'failed') return out.error ? 'failed: ' + noQuery(out.error) : 'timed out'
  return out.kind
}

async function openPage(opener: ExternalUrlOpener, name: string, url: string): Promise<void> {
  try {
    await opener.open(url)
  } catch (e) {
    log.warn('sign-in ' + name + ': browser open failed: ' + noQuery(e instanceof Error ? e.message : String(e)))
    throw e
  }
  step(name, 'browser opened')
}

function inTerminal(verb: 'login' | 'logout', name: string, cwd: string): McpAuthOutcome {
  return { kind: 'use-terminal', command: mcpCliCommand(verb, name), cwd }
}

async function reconnectAll(handles: McpRuntime[], name: string): Promise<void> {
  await Promise.allSettled(
    handles.map(async (h) => {
      if (h.reconnectMcpServer) await withTimeout(h.reconnectMcpServer(name), RECONNECT_TIMEOUT_MS)
    })
  )
}

async function statusOf(h: McpRuntime, name: string): Promise<McpServerStatus | undefined> {
  if (!h.mcpServerStatus) return undefined
  return (await withTimeout(h.mcpServerStatus(), STATUS_TIMEOUT_MS)).find((s) => s.name === name)
}

export class McpProjectAuth {
  public constructor(
    private readonly handles: McpProjectHandles,
    private readonly allRuns: () => McpRuntime[],
    private readonly opener: ExternalUrlOpener | undefined,
    private readonly wait: SignInWait = SIGN_IN_WAIT
  ) {}

  public signIn(projectId: string, projectPath: string, name: string): Promise<McpAuthOutcome> {
    const opener = this.opener
    if (!opener) return Promise.resolve(inTerminal('login', name, projectPath))
    const t0 = Date.now()
    step(name, 'start')
    return this.handles
      .use(projectId, projectPath, async (first): Promise<McpAuthOutcome> => {
        const start: McpAuthStart = (await first.mcpAuthenticate?.(name)) ?? { kind: 'unavailable' }
        step(name, 'engine answered ' + start.kind)
        if (start.kind === 'unavailable' || start.kind === 'browser') return inTerminal('login', name, projectPath)
        if (start.kind === 'callback') {
          step(name, 'callback on port ' + redirectPort(start.url))
          await openPage(opener, name, start.url)
          if (!(await this.connected(first, name))) return { kind: 'failed' }
        }
        await reconnectAll(this.othersThan(first), name)
        return { kind: 'signed-in' }
      })
      .catch(failed)
      .then((out) => {
        step(name, outcomeText(out) + ' after ' + (Date.now() - t0) + ' ms')
        return out
      })
  }

  public signOut(projectId: string, projectPath: string, name: string): Promise<McpAuthOutcome> {
    return this.handles
      .use(projectId, projectPath, async (first): Promise<McpAuthOutcome> => {
        if ((await first.mcpClearAuth?.(name)) !== 'cleared') return inTerminal('logout', name, projectPath)
        await reconnectAll(this.othersThan(first), name)
        return { kind: 'signed-out' }
      })
      .catch(failed)
  }

  public reconnect(projectId: string, projectPath: string, name: string): Promise<McpServerStatus | null> {
    return this.handles
      .use(projectId, projectPath, async (first) => {
        await reconnectAll([first, ...this.othersThan(first)], name)
        return (await statusOf(first, name)) ?? null
      })
      .catch(() => null)
  }

  private othersThan(first: McpRuntime): McpRuntime[] {
    return this.allRuns().filter((r) => r !== first)
  }

  private async connected(h: McpRuntime, name: string): Promise<boolean> {
    const deadline = Date.now() + this.wait.totalMs
    while (Date.now() < deadline) {
      if ((await statusOf(h, name).catch(() => undefined))?.status === 'connected') return true
      await delay(this.wait.pollMs)
    }
    return false
  }
}
