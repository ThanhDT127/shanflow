// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent } from '@shared/protocol'
import type { RemoteOpenFacts } from '../../ports'
import type { AgyAppTools } from '../app-tools'
import type { HistoryCache } from '../history-cache'
import type { PromptLedgers } from '../ledger'
import type { TurnRecords } from '../turn-records'
import type { AgySubAgents } from '../local/sub-agents'
import type { AgyWorkflowAgents } from '../local/workflow-agents'
import type { AgyProfile } from './agy-profile'
import type { AgyWindows } from './compact'
import type { AcpRecordStore } from './record'
import type { AcpPipeline } from './run-pipeline'
import type { AcpSubAgents } from './run-subagents'
import type { AcpWorkflows } from './run-workflows'
import type { AcpSession, AcpSessions, OpenRequest, SessionSettings } from './sessions'
import type { AcpStop, KillPid, StopTimings } from './stop'
import type { SideUpdate } from './updates'
import type { AcpRun } from './run'

export interface AcpSideHost {
  readonly sessionId: string
  cid(): string
  emit(e: AgentEvent): void
}
export type AcpSideHandler = (update: SideUpdate, host: AcpSideHost) => void

export interface AcpRunDeps {
  sessions: AcpSessions
  ledgers: PromptLedgers
  records: TurnRecords
  record: AcpRecordStore
  cache: HistoryCache
  appTools: AgyAppTools
  profile: AgyProfile
  where: OpenRequest['where']
  saveDir(): string
  spent(sessionId: string, cid: string, turnTokens: number): number
  settings(p: Pick<RemoteOpenFacts, 'model' | 'thinking'>): SessionSettings
  windows: AgyWindows
  signedOut(): void
  live(run: AcpRun, on: boolean): void
  side?: AcpSideHandler | undefined
  workflowAgents?: AgyWorkflowAgents | undefined
  subAgents?: AgySubAgents | undefined
  workflowPollMs?: number | undefined
  remoteReady?: ((sessionId: string) => Promise<void>) | undefined
  attachedQuietMs?: number | undefined
  timings?: StopTimings | undefined
  stallMs?: number | undefined
  retryMs?: number | undefined
  kill?: KillPid | undefined
}

export interface Live {
  session: AcpSession
  pipeline: AcpPipeline
  stopper: AcpStop
  workflows: AcpWorkflows
  subAgents: AcpSubAgents
}
