// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { sessionEngine } from '@shared/codex'
import { newViewOptions } from '@shared/options'
import { useStore } from '../../store'
import { PLAYGROUND_ID } from '../../store/playground'
import type { NewSessionCtx } from './useComposer'

const AGAIN_MS = 60_000
const warmedAt = new Map<string, number>()

export function warmThread(sessionId: string): void {
  const s = useStore.getState().sessions.find((x) => x.id === sessionId)
  if (!s?.agentSessionId || sessionEngine(s) === 'claude') return
  const now = Date.now()
  if (now - (warmedAt.get(sessionId) ?? 0) < AGAIN_MS) return
  warmedAt.set(sessionId, now)
  void window.api.warmSession(sessionId).catch(() => {})
}

let lastNew = { key: '', at: 0 }

export function warmNewThread(ns: NewSessionCtx): void {
  const s = useStore.getState()
  const placed = s.newPlace?.projectId === ns.projectId && s.newPlace.kind !== 'group'
  const engine = ns.engine
  if ((engine !== 'antigravity' && engine !== 'codex') || !ns.projectId || ns.projectId === PLAYGROUND_ID || ns.isolation || placed) return
  const key = JSON.stringify([engine, ns.projectId, s.newDirs])
  const now = Date.now()
  if (key === lastNew.key && now - lastNew.at < AGAIN_MS) return
  lastNew = { key, at: now }
  const setup = { engine, options: newViewOptions(engine, s.newOpts), ...(s.newDirs.length ? { extraDirs: s.newDirs } : {}) }
  void window.api.warmNewThread(ns.projectId, setup).catch(() => {})
}

export function forgetNewWarm(): void {
  lastNew = { key: '', at: 0 }
}
