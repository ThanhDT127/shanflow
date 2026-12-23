// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SubAgentMeta } from '@shared/protocol'
import type { ThreadItem } from '../types'
import { historyToThreadItems } from '../../thread/history-items'
import { nextId } from '../ids'
import { sessionEngineOf } from '../context-window'
import type { StoreGet, StoreSet } from './kit'

const api = window.api

async function fetchSubAgentRuns(sessionId: string): Promise<Record<string, ThreadItem[]>> {
  try {
    const runs = await api.getSubAgentRuns(sessionId)
    const out: Record<string, ThreadItem[]> = {}
    for (const [parentId, items] of Object.entries(runs)) {
      out[parentId] = historyToThreadItems(items, nextId)
    }
    return out
  } catch {
    return {}
  }
}

async function fetchSubAgentMeta(sessionId: string): Promise<Record<string, SubAgentMeta>> {
  try {
    return await api.getSubAgentMeta(sessionId)
  } catch {
    return {}
  }
}

export async function refreshSubAgents(set: StoreSet, get: StoreGet, id: string): Promise<void> {
  const wanted = get().subAgentRuns[id] !== undefined
  const [runs, meta] = sessionEngineOf(get(), id) === 'claude'
    ? await claudeRefresh(get, id, wanted)
    : await Promise.all([wanted ? fetchSubAgentRuns(id) : undefined, fetchSubAgentMeta(id)])
  set((s) => ({
    ...(runs ? { subAgentRuns: { ...s.subAgentRuns, [id]: runs } } : {}),
    subAgentMeta: { ...s.subAgentMeta, [id]: meta }
  }))
}

type Refresh = [Record<string, ThreadItem[]> | undefined, Record<string, SubAgentMeta>]

async function claudeRefresh(get: StoreGet, id: string, wanted: boolean): Promise<Refresh> {
  const meta = await fetchSubAgentMeta(id)
  return [wanted && !sameMeta(get().subAgentMeta[id], meta) ? await fetchSubAgentRuns(id) : undefined, meta]
}

function sameMeta(a: Record<string, SubAgentMeta> | undefined, b: Record<string, SubAgentMeta>): boolean {
  if (!a) return false
  const keys = Object.keys(b)
  if (Object.keys(a).length !== keys.length) return false
  return keys.every((k) => {
    const x = a[k], y = b[k]
    return x !== undefined && x.model === y?.model && x.tokens === y?.tokens && x.durationMs === y?.durationMs
  })
}

export async function ensureSubAgentRuns(set: StoreSet, get: StoreGet, id: string): Promise<void> {
  if (get().subAgentRuns[id] !== undefined) return
  const runs = await fetchSubAgentRuns(id)
  set((s) => ({ subAgentRuns: { ...s.subAgentRuns, [id]: runs } }))
}
