// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { CodexUnavailableError, CodexWontRunError } from '../errors'
import type { ServerExitStatus } from './supervisor'

export class StartupExit extends Error {
  public constructor(
    public readonly status: ServerExitStatus,
    public readonly stderr: readonly string[] = []
  ) {
    super(`codex app-server exited during startup (code ${status.code}, signal ${status.signal})`)
  }
}

const MACHINE_BUSY = new Set(['EMFILE', 'ENFILE', 'EAGAIN', 'ENOMEM', 'EBUSY', 'ETXTBSY'])

export function toUnavailable(err: unknown): CodexUnavailableError {
  if (err instanceof CodexUnavailableError) return err
  const detail = err instanceof Error ? err.message : String(err)
  return binaryWontRun(err) ? new CodexWontRunError(detail) : new CodexUnavailableError('spawn-failed', detail)
}

function binaryWontRun(err: unknown): boolean {
  const code = err instanceof StartupExit ? err.status.error : (err as { code?: unknown } | null)?.code
  if (err instanceof StartupExit && code === undefined) return true
  return typeof code === 'string' && !MACHINE_BUSY.has(code)
}
