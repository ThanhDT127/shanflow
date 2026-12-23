// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { logger } from '../../platform/logger'
import { spawnProcessGroup } from '../../platform/process-group'
import type { ProcessTable } from '../../platform/process-table'
import { stdioTransport, type LineTransport } from './wire/line-transport'
import { AcpConnection, type AcpWireTap } from './wire/connection'
import type { InitializeParams } from './wire/types'
import { ProcessTree } from './process-tree'

export const AGY_ACP_ARGV: readonly string[] = ['acp', '--process-per-session']

export const acpArgv = (dirs: string[]): string[] => [...AGY_ACP_ARGV, ...dirs.flatMap((dir) => ['--add-dir', dir])]

export interface SpawnedAgy {
  readonly transport: LineTransport
  readonly pid: number
  kill(signal: NodeJS.Signals, group: boolean): void
  exited: Promise<number | null>
  closeStdin?(): void
  onStderr?(listener: (chunk: string) => void): void
  startError?(): string | undefined
}

export type SpawnAgy = (argv: string[], env: NodeJS.ProcessEnv, cwd: string) => SpawnedAgy

export interface AgyLaunch {
  argv: string[]
  env: NodeJS.ProcessEnv
  cwd: string
}

export interface LadderTimings {
  termAfterMs: number
  killAfterMs: number
}

export const STOP_LADDER: LadderTimings = { termAfterMs: 2_000, killAfterMs: 5_000 }

export interface AcpProcessDeps {
  table: ProcessTable
  clientInfo: InitializeParams['clientInfo']
  ladder?: LadderTimings
  tap?: AcpWireTap
  label?: string
  signal?: AbortSignal
  retry?: StartRetry
  initializeMs?: number
}

export interface StartRetry {
  tries: number
  delayMs: number
}

export const START_RETRY: StartRetry = { tries: 5, delayMs: 3_000 }
const RETRIED_CODES: ReadonlySet<string> = new Set(['EBUSY', 'ENOENT', 'EACCES', 'EPERM', 'ETXTBSY', 'UNKNOWN'])

type Opened = AcpProcess | { err: unknown; code: string | undefined }

const codeOf = (err: unknown): string | undefined => {
  const code = (err as { code?: unknown } | undefined)?.code
  return typeof code === 'string' ? code : undefined
}

const pause = (ms: number, signal: AbortSignal | undefined): Promise<void> =>
  new Promise((resolve) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => (clearTimeout(timer), resolve()), { once: true })
  })

const STDERR_LINES = 50
const NOTE_LINES = 10
const NOTE_CHARS = 90
const TIMESTAMP = /^\d{4}-\d\d-\d\dT[\d:.]+Z?\s+/

const stderrNote = (lines: readonly string[]): string =>
  lines.length ? `; its last error output:\n${lines.slice(-NOTE_LINES).map((l) => l.replace(TIMESTAMP, '').slice(0, NOTE_CHARS)).join('\n')}` : ''
const LOGGED_STDERR_LINES = 500
const log = logger('antigravity/acp-process')

const SCRUBBED_PREFIXES = ['GEMINI_', 'GOOGLE_', 'CCUI_AGY_', 'ANTHROPIC_', 'CLAUDE_CODE_', 'CLAUDECODE', 'OPENAI_', 'CODEX_', 'ELECTRON_']
const SCRUBBED_NAMES = ['__CFBundleIdentifier', 'PWD', 'OLDPWD', 'SHLVL', '_']
const PATH_FLOOR = ['/usr/local/bin', '/opt/homebrew/bin']

export function acpEnv(base: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {}
  for (const [name, value] of Object.entries(base)) {
    const upper = name.toUpperCase()
    if (value !== undefined && !SCRUBBED_NAMES.includes(name) && !SCRUBBED_PREFIXES.some((p) => upper.startsWith(p))) env[name] = value
  }
  if (process.platform !== 'win32') {
    const dirs = (env.PATH ?? '').split(':').filter(Boolean)
    env.PATH = [...dirs, ...PATH_FLOOR.filter((d) => !dirs.includes(d))].join(':')
  }
  return env
}

export const spawnAgy =
  (binary: string): SpawnAgy =>
  (argv, env, cwd) => {
    const listeners: Array<(chunk: string) => void> = []
    const group = spawnProcessGroup(binary, argv, { cwd, env: acpEnv(env), onStderr: (chunk) => listeners.forEach((l) => l(chunk)) })
    const { child } = group
    let startError: string | undefined
    const exited = new Promise<number | null>((resolve) => {
      child.once('exit', (code) => resolve(code))
      child.on('error', (err: NodeJS.ErrnoException) => {
        log.error(`agy process error (${err.code ?? 'no code'}): ${err.message}`)
        if (child.pid !== undefined) return
        startError = err.code ?? 'UNKNOWN'
        resolve(null)
      })
    })
    return {
      transport: stdioTransport(child.stdin, child.stdout),
      pid: child.pid ?? -1,
      exited,
      closeStdin: () => child.stdin.end(),
      onStderr: (listener) => void listeners.push(listener),
      startError: () => startError,
      kill: (signal, whole) => {
        if (whole) return void group.killTree(signal)
        try {
          child.kill(signal)
        } catch {
        }
      }
    }
  }

export class AcpProcess {
  public readonly conn: AcpConnection
  public readonly tree: ProcessTree
  public readonly pid: number
  public readonly startedAt = Date.now()
  private readonly stderr: string[] = []
  private logged = 0
  private stopping: Promise<void> | undefined
  private gone = false

  public constructor(
    private readonly child: SpawnedAgy,
    private readonly deps: AcpProcessDeps
  ) {
    this.pid = child.pid
    this.conn = new AcpConnection(child.transport, deps.tap)
    this.tree = new ProcessTree(deps.table, child.pid)
    child.onStderr?.((chunk) => this.keepStderr(chunk))
    void child.exited.then(() => {
      this.gone = true
      this.conn.close('exit')
    })
    this.conn.onClose(() => void this.stop())
  }

  public static async open(spawn: SpawnAgy, launch: AgyLaunch, deps: AcpProcessDeps): Promise<AcpProcess> {
    const { tries, delayMs } = deps.retry ?? START_RETRY
    for (let attempt = 1; ; attempt++) {
      const opened = await AcpProcess.openOnce(spawn, launch, deps)
      if (opened instanceof AcpProcess) return opened
      const { err, code } = opened
      if (code === undefined || !RETRIED_CODES.has(code) || attempt >= tries || deps.signal?.aborted) throw err
      log.warn(`agy did not start (${code}), trying again (${attempt}/${tries - 1})`)
      await pause(delayMs, deps.signal)
      if (deps.signal?.aborted) throw err
    }
  }

  private static async openOnce(spawn: SpawnAgy, launch: AgyLaunch, deps: AcpProcessDeps): Promise<Opened> {
    let proc: AcpProcess
    try {
      proc = new AcpProcess(spawn(launch.argv, launch.env, launch.cwd), deps)
    } catch (err) {
      return { err, code: codeOf(err) }
    }
    try {
      await proc.conn.initialize(deps.clientInfo, undefined, deps.initializeMs)
      return proc
    } catch (err) {
      proc.killTree('SIGKILL')
      log.warn(`agy did not start: ${err instanceof Error ? err.message : String(err)}${stderrNote(proc.stderrTail())}`)
      return { err, code: proc.child.startError?.() }
    }
  }

  public get alive(): boolean {
    return !this.gone
  }

  public stderrTail(): string[] {
    return [...this.stderr]
  }

  public killTree(signal: 'SIGTERM' | 'SIGKILL'): void {
    this.child.kill(signal, true)
  }

  public stop(): Promise<void> {
    this.stopping ??= this.runLadder()
    return this.stopping
  }

  private async runLadder(): Promise<void> {
    const { termAfterMs, killAfterMs } = this.deps.ladder ?? STOP_LADDER
    this.child.closeStdin?.()
    if (!(await this.exitsWithin(termAfterMs))) {
      this.child.kill('SIGTERM', process.platform === 'win32')
      if (!(await this.exitsWithin(killAfterMs - termAfterMs))) this.killTree('SIGKILL')
    }
    await this.child.exited
    this.killTree('SIGKILL')
  }

  private async exitsWithin(ms: number): Promise<boolean> {
    let timer: ReturnType<typeof setTimeout> | undefined
    const timeout = new Promise<false>((resolve) => {
      timer = setTimeout(() => resolve(false), ms)
    })
    try {
      return await Promise.race([this.child.exited.then(() => true as const), timeout])
    } finally {
      clearTimeout(timer)
    }
  }

  private keepStderr(chunk: string): void {
    for (const line of chunk.split('\n')) {
      if (!line.trim()) continue
      this.stderr.push(line)
      this.logStderr(line)
    }
    this.stderr.splice(0, Math.max(0, this.stderr.length - STDERR_LINES))
  }

  private logStderr(line: string): void {
    if (this.logged > LOGGED_STDERR_LINES) return
    this.logged++
    const said = this.logged > LOGGED_STDERR_LINES ? 'later lines not logged' : line.slice(0, 1000)
    log.info(`[${this.deps.label ?? `pid ${this.pid}`}] agy stderr`, said)
  }
}
