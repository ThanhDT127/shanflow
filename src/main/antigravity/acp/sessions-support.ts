// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createHash } from 'node:crypto'
import type { ProcessTable } from '../../platform/process-table'
import type { HistoryCache } from '../history-cache'
import type { Meta } from './acp-session'
import type { AgyProfile } from './agy-profile'
import { AGY_COMPACT_ENV } from './compact'
import { acpEnv, type AcpProcess, type LadderTimings, type SpawnAgy } from './process'
import type { AcpConversation, AcpMeta, AcpRecordStore } from './record'
import type { OpenRequest } from './session-open'
import type { KillPid, StopTimings } from './stop'
import type { InitializeParams, SessionUpdate } from './wire/types'

export interface AcpSessionsDeps {
  spawn: SpawnAgy
  env: NodeJS.ProcessEnv
  table: ProcessTable
  clientInfo: InitializeParams['clientInfo']
  profile: AgyProfile
  record: AcpRecordStore
  cache: Pick<HistoryCache, 'closed'>
  observe?: ((sessionId: string, update: SessionUpdate) => void) | undefined
  closed?: ((sessionId: string) => void) | undefined
  idleMs?: number | undefined
  maxLive?: number | undefined
  ladder?: LadderTimings | undefined
  timings?: StopTimings | undefined
  kill?: KillPid | undefined
  adopt?: ((cid: string) => void) | undefined
  tier?: ((plan: string) => void) | undefined
  mcpConfigStamp?: (() => string) | undefined
  mcpSettled?: ((agy: AcpProcess, sessionId: string) => Promise<void>) | undefined
}

export const fingerprintOf = (req: Pick<OpenRequest, 'cwd' | 'dirs' | 'specs' | 'compactAt' | 'compactDefault' | 'guidance'>, mcpConfig = ''): string =>
  createHash('sha256').update(JSON.stringify([req.cwd, req.dirs, req.specs, req.compactDefault ? 0 : (req.compactAt ?? 0), req.guidance ?? '', mcpConfig])).digest('hex')

export function sessionEnv(base: NodeJS.ProcessEnv, req: Pick<OpenRequest, 'compactAt'>): NodeJS.ProcessEnv {
  const env = acpEnv(base)
  if (req.compactAt) env[AGY_COMPACT_ENV] = String(req.compactAt)
  return env
}


export function settled(p: Promise<unknown>, signal: AbortSignal | undefined): Promise<void> {
  const done = p.then(
    () => undefined,
    () => undefined
  )
  if (!signal) return done
  return Promise.race([done, new Promise<void>((resolve) => (signal.aborted ? resolve() : signal.addEventListener('abort', () => resolve(), { once: true })))])
}

export function metaOf(conv: AcpConversation, acpSessionId: string, req: OpenRequest): Meta {
  const { k: _k, ...kept }: Partial<AcpMeta> = conv.meta ?? {}
  return { ...kept, acpSessionId, cwd: req.cwd, dirs: req.dirs, nextIndex: conv.nextIndex }
}
