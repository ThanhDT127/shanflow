// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { LineReader } from '../../platform/line-reader'
import { logger } from '../../platform/logger'
import { spawnProcessGroup, type ProcessGroup } from '../../platform/process-group'
import type { LineTransport } from './rpc'
import type { CodexLaunchSpec, ServerExitStatus, SpawnedServer } from './supervisor'

const log = logger('codex/server')

const STDERR_LINES_PER_WINDOW = 50
const STDERR_WINDOW_MS = 10_000
const STDERR_TAIL_LINES = 10, STDERR_TAIL_CHARS = 90, STDERR_DRAIN_MS = 250
const TIMESTAMP = /^\d{4}-\d\d-\d\dT[\d:.]+Z?\s+/

export function spawnCodexServer(spec: CodexLaunchSpec, maxLine?: number): SpawnedServer {
  return new CodexServerProcess(spec, maxLine)
}

class CodexServerProcess implements SpawnedServer {
  public readonly transport: LineTransport
  public readonly exited: Promise<ServerExitStatus>
  private readonly group: ProcessGroup
  private readonly closeListeners: Array<(err?: Error) => void> = []
  private readonly stderr = new RateLimitedStderr()

  public constructor(spec: CodexLaunchSpec, maxLine?: number) {
    this.group = spawnProcessGroup(spec.binary, spec.args, {
      cwd: spec.cwd,
      env: spec.env,
      onStderr: (chunk) => this.stderr.write(chunk)
    })
    const { child } = this.group
    child.stdin.on('error', (err) => log.debug(`stdin: ${err.message}`))
    const lines = new LineReader(child.stdout, maxLine)
    lines.on('close', () => this.fireClose())
    this.transport = {
      send: (line) => {
        if (child.stdin.writable) child.stdin.write(line + '\n')
      },
      onLine: (cb) => {
        lines.on('line', cb)
      },
      onOversized: (cb) => {
        lines.on('oversized', cb)
      },
      onClose: (cb) => {
        this.closeListeners.push(cb)
      }
    }
    const stderrDrained = new Promise<void>((resolve) => {
      child.stderr.once('close', resolve)
      child.once('exit', () => setTimeout(resolve, STDERR_DRAIN_MS).unref())
    })
    this.exited = new Promise((resolve) => {
      child.once('exit', (code, signal) => void stderrDrained.then(() => resolve({ code, signal })))
      child.on('error', (err) => {
        log.error(`codex app-server process error: ${err.message}`)
        if (child.pid === undefined) {
          this.fireClose(err)
          resolve({ code: null, signal: null, error: (err as NodeJS.ErrnoException).code })
        }
      })
    })
  }

  public get pid(): number | undefined {
    return this.group.child.pid
  }

  public stderrTail(): string[] {
    return this.stderr.tail()
  }

  public closeStdin(): void {
    this.group.child.stdin.end()
  }

  public kill(signal: NodeJS.Signals): void {
    this.group.killTree(signal)
  }

  private fireClose(err?: Error): void {
    for (const cb of this.closeListeners.splice(0)) cb(err)
  }
}

class RateLimitedStderr {
  private windowStartMs = 0
  private linesInWindow = 0
  private droppedLines = 0
  private readonly lastLines: string[] = []

  public write(chunk: string): void {
    for (const line of chunk.split(/\r?\n/)) if (line.trim()) this.writeLine(line)
  }

  public tail(): string[] {
    return [...this.lastLines]
  }

  private writeLine(line: string): void {
    this.lastLines.push(line.replace(TIMESTAMP, '').slice(0, STDERR_TAIL_CHARS))
    if (this.lastLines.length > STDERR_TAIL_LINES) this.lastLines.shift()
    const now = Date.now()
    if (now - this.windowStartMs >= STDERR_WINDOW_MS) {
      if (this.droppedLines) log.debug(`(${this.droppedLines} stderr lines dropped)`)
      this.windowStartMs = now
      this.linesInWindow = 0
      this.droppedLines = 0
    }
    if (this.linesInWindow++ < STDERR_LINES_PER_WINDOW) log.debug(line)
    else this.droppedLines++
  }
}
