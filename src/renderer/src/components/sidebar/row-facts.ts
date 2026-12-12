// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useCallback, useSyncExternalStore } from 'react'
import type { Session } from '@shared/protocol'
import { useStore, inListedWorktree } from '../../store'
import type { State } from '../../store/types'
import { sessionStatus } from '../../store/session-status'
import { effectiveStatus, sessionAsk } from '../lib/presence'
import { repeatOf, runNameOf } from './ScheduleMarks'

export type RowFacts = ReturnType<typeof readFacts>

export function readFacts(s: State, session: Session) {
  const status = effectiveStatus(sessionStatus(s, session.id) ?? session.status, s.tasks[session.id])
  return {
    status,
    unseen: s.unseen[session.id] ?? false,
    offline: s.offline[session.id] ?? false,
    ask: sessionAsk(status, s.threads[session.id]),
    inbox: s.inbox[session.id] ?? 0,
    listed: inListedWorktree(s, session),
    runName: runNameOf(s, session),
    repeat: repeatOf(s, session.id),
    picked: !!s.rowSel?.ids.includes(session.id)
  }
}

export const KEYED = ['statuses', 'runMeta', 'runPhase', 'presenceLit', 'tasks', 'threads', 'unseen', 'offline', 'inbox'] as const
export const WHOLE = ['worktrees', 'schedules', 'rowSel'] as const

interface Held {
  session: Session
  keyed: unknown[]
  whole: unknown[]
  facts: RowFacts
}

const held = new Map<string, Held>()

function unmoved(h: Held, s: State, session: Session): boolean {
  if (h.session !== session) return false
  for (let i = 0; i < WHOLE.length; i++) if (h.whole[i] !== s[WHOLE[i]!]) return false
  for (let i = 0; i < KEYED.length; i++) if (h.keyed[i] !== (s[KEYED[i]!] as Record<string, unknown>)[session.id]) return false
  return true
}

const sameFacts = (a: RowFacts, b: RowFacts): boolean =>
  (Object.keys(a) as (keyof RowFacts)[]).every((k) => a[k] === b[k])

export function rowFacts(s: State, session: Session): RowFacts {
  const h = held.get(session.id)
  if (h && unmoved(h, s, session)) return h.facts
  const read = readFacts(s, session)
  const facts = h && sameFacts(h.facts, read) ? h.facts : read
  held.set(session.id, {
    session,
    keyed: KEYED.map((k) => (s[k] as Record<string, unknown>)[session.id]),
    whole: WHOLE.map((k) => s[k]),
    facts
  })
  return facts
}

const wakes = new Map<string, Set<() => void>>()
let unsubscribe: (() => void) | undefined

function touched(s: State, prev: State): Iterable<string> {
  if (WHOLE.some((k) => s[k] !== prev[k])) return wakes.keys()
  const ids = new Set<string>()
  for (const k of KEYED) {
    const now = s[k] as Record<string, unknown>
    const was = prev[k] as Record<string, unknown>
    if (now === was) continue
    for (const id in now) if (now[id] !== was[id]) ids.add(id)
    for (const id in was) if (!(id in now)) ids.add(id)
  }
  return ids
}

function onStore(s: State, prev: State): void {
  for (const id of touched(s, prev)) {
    const h = held.get(id)
    const ws = wakes.get(id)
    if (!h || !ws || unmoved(h, s, h.session) || rowFacts(s, h.session) === h.facts) continue
    for (const wake of ws) wake()
  }
}

function watch(id: string, wake: () => void): () => void {
  const ws = wakes.get(id) ?? new Set()
  ws.add(wake)
  wakes.set(id, ws)
  unsubscribe ??= useStore.subscribe(onStore)
  return () => {
    ws.delete(wake)
    if (ws.size) return
    wakes.delete(id)
    held.delete(id)
    if (wakes.size) return
    unsubscribe?.()
    unsubscribe = undefined
  }
}

export function useRowFacts(session: Session): RowFacts {
  const id = session.id
  const subscribe = useCallback((wake: () => void) => watch(id, wake), [id])
  return useSyncExternalStore(subscribe, () => rowFacts(useStore.getState(), session))
}
