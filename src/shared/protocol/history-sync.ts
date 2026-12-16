// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.

export type HistoryEngine = 'claude' | 'codex'

export type HistorySyncMode = 'unset' | 'auto' | 'off'

export const HISTORY_SYNC_MAX_PATHS = 500

export const HISTORY_RECENT_MS = 90 * 24 * 60 * 60 * 1000

export interface HistoryCandidate {
  path: string
  name: string
  engines: HistoryEngine[]
  sessionCount: number
  lastActiveAt: number
  exists: boolean
  alreadyAdded: boolean
}

export type HistorySyncCheck =
  | { mode: 'off' }
  | { mode: 'auto'; added: number }
  | { mode: 'unset'; candidates: HistoryCandidate[] }

export interface HistorySyncResult {
  added: number
}

export interface HistorySyncApi {
  checkHistorySync(): Promise<HistorySyncCheck>
  scanHistory(): Promise<HistoryCandidate[]>
  applyHistorySync(paths: string[], mode: 'auto' | 'off'): Promise<HistorySyncResult>
  getHistorySyncMode(): Promise<HistorySyncMode>
  setHistorySyncMode(mode: HistorySyncMode): Promise<void>
}
