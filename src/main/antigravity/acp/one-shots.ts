// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AcpListener } from './acp-session'
import { withCapabilities, type AgyProfile } from './agy-profile'
import { openAcpSession, takesDirectories, type OpenRequest } from './session-open'
import type { AcpConnection } from './wire/connection'
import type { ContentBlock, PromptResult } from './wire/types'
import { logger } from '../../platform/logger'
import type { ProcessTable } from '../../platform/process-table'
import { acpEnv, AcpProcess, acpArgv, type LadderTimings, type SpawnAgy } from './process'
import type { InitializeParams } from './wire/types'

export interface OneShotDeps {
  profile: AgyProfile
  where: OpenRequest['where']
  spawn: SpawnAgy
  env: NodeJS.ProcessEnv
  table: ProcessTable
  clientInfo: InitializeParams['clientInfo']
  ladder?: LadderTimings | undefined
  own?: ((agyId: string) => void) | undefined
}

export interface PromptWire {
  conn: AcpConnection
  agyId: string
  listen(listener: Pick<AcpListener, 'update' | 'request'>): void
}

export function sendPrompt(wire: PromptWire, prompt: ContentBlock[], signal: AbortSignal): Promise<PromptResult> {
  return wire.conn.request<PromptResult>('session/prompt', { sessionId: wire.agyId, prompt }, signal)
}

interface OneShot {
  ready: Promise<AcpProcess>
  opened(onAbort: () => void): void
  close(): Promise<void>
}

const log = logger('antigravity/acp-one-shots')

export class AcpOneShots {
  private readonly live = new Set<AcpProcess>()

  public constructor(private readonly deps: OneShotDeps) {}

  public get active(): boolean {
    return this.live.size > 0
  }

  public async prompt<T>(open: Pick<OpenRequest, 'cwd' | 'dirs' | 'settings' | 'mode'>, signal: AbortSignal, answer: (wire: PromptWire, frame: string | undefined) => Promise<T>, context?: Promise<string | undefined>): Promise<T> {
    signal.throwIfAborted()
    let shot = this.start(open.cwd, signal)
    try {
      const [first, frame] = await Promise.all([shot.ready, context])
      signal.throwIfAborted()
      let { conn } = first
      if (open.dirs.length && !takesDirectories(conn)) {
        await shot.close()
        shot = this.start(open.cwd, signal, open.dirs)
        conn = (await shot.ready).conn
      }
      signal.throwIfAborted()
      const profile = withCapabilities(this.deps.profile, conn.caps)
      const { acpSessionId: agyId } = await openAcpSession(conn, profile, undefined, { ...open, signal, specs: [], where: this.deps.where })
      this.deps.own?.(agyId)
      shot.opened(() => conn.notify('session/cancel', { sessionId: agyId }))
      signal.throwIfAborted()
      return await answer({
        conn, agyId,
        listen: (l) => {
          conn.onUpdate((_, update) => l.update(update))
          conn.onRequest(l.request)
        }
      }, frame)
    } finally {
      await shot.close()
    }
  }

  public start(cwd: string, signal: AbortSignal, dirs: string[] = []): OneShot {
    const { deps } = this
    const proc = new AcpProcess(deps.spawn(acpArgv(dirs), acpEnv(deps.env), cwd), { table: deps.table, clientInfo: deps.clientInfo, ...(deps.ladder ? { ladder: deps.ladder } : {}) })
    this.live.add(proc)
    let answer = (): void => void proc.stop()
    const abort = (): void => answer()
    signal.addEventListener('abort', abort, { once: true })
    const ready = proc.conn.initialize(deps.clientInfo, signal).then(
      () => proc,
      (err: unknown) => {
        if (signal.aborted) throw err
        proc.killTree('SIGKILL')
        log.warn(`agy did not start: ${err instanceof Error ? err.message : String(err)}`, proc.stderrTail().join('\n'))
        throw err
      }
    )
    return {
      ready,
      opened: (onAbort) => {
        answer = onAbort
      },
      close: () => {
        signal.removeEventListener('abort', abort)
        return proc
          .stop()
          .catch((err: unknown) => log.warn(`close failed: ${err instanceof Error ? err.message : String(err)}`))
          .finally(() => this.live.delete(proc))
      }
    }
  }

  public async dispose(): Promise<void> {
    await Promise.all([...this.live].map((p) => p.stop()))
  }
}
