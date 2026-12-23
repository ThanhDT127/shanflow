// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { trace } from '../../components/lib/trace'
import type { StoreSet } from './kit'
import type { SmartRunPending } from './smartrun'

const api = window.api
const log = trace('store')

export function settlePending(set: StoreSet, runId: string, pending: SmartRunPending): void {
  set((s) => {
    if (s.smartRunPending[runId] !== pending) return s
    const { [runId]: _p, ...smartRunPending } = s.smartRunPending
    return { smartRunPending }
  })
}

export function startRun(set: StoreSet, runId: string, confirmed: boolean): void {
  log('runSmartRun', { runId, confirmed })
  set((s) => ({
    smartRunPending: { ...s.smartRunPending, [runId]: 'starting' },
    smartRunOutput: { ...s.smartRunOutput, [runId]: [] },
    smartRunStopOutput: { ...s.smartRunStopOutput, [runId]: '' },
    smartRunConfirm: s.smartRunConfirm === runId ? null : s.smartRunConfirm
  }))
  void api
    .runSmartRun(runId, confirmed)
    .catch(() => {})
    .finally(() => settlePending(set, runId, 'starting'))
}

export function restartRun(set: StoreSet, runId: string): void {
  log('restartSmartRun', { runId })
  set((s) => ({
    smartRunPending: { ...s.smartRunPending, [runId]: 'restarting' },
    smartRunOutput: { ...s.smartRunOutput, [runId]: [] },
    smartRunStopOutput: { ...s.smartRunStopOutput, [runId]: '' }
  }))
  void api
    .restartSmartRun(runId)
    .catch(() => {})
    .finally(() => settlePending(set, runId, 'restarting'))
}
