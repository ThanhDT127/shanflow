// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Session, SessionStatus } from '@shared/protocol'
import { atRest } from '../components/lib/burn'
import { effectiveStatus } from '../components/lib/presence'
import { childrenOf } from '@shared/nesting'
import { sessionStatus } from './session-status'
import type { SessionTask } from './task-types'
import type { State } from './types'
import type { MessageKey } from '@shared/i18n'
import { getT } from '../i18n'

export { childrenOf }

type Lineage = Pick<Session, 'id' | 'parentId'>

export function parentOf<S extends Lineage>(sessions: readonly S[], s: Pick<Session, 'parentId'>): S | undefined {
  return s.parentId ? sessions.find((x) => x.id === s.parentId) : undefined
}

export function nestedIds(sessions: readonly Lineage[]): Set<string> {
  const ids = new Set(sessions.map((s) => s.id))
  return new Set(sessions.filter((s) => !!s.parentId && ids.has(s.parentId)).map((s) => s.id))
}

export function nestedUnder(s: Pick<State, 'sessions' | 'archivedSessions'>, ids: readonly string[]): Session[] {
  const all = [...s.sessions, ...s.archivedSessions]
  return ids.flatMap((id) => childrenOf(all, id)).filter((x) => !ids.includes(x.id))
}

export const atWork = (s: State, x: Session): boolean => !atRest(effectiveStatus(sessionStatus(s, x.id) ?? x.status, s.tasks[x.id]))

const STATE_WORD: Record<SessionStatus, MessageKey> = {
  error: 'chrome.nest.failed',
  'awaiting-permission': 'chrome.nest.needsYou',
  'awaiting-input': 'chrome.nest.needsYou',
  running: 'chrome.nest.running',
  stopped: 'chrome.nest.stopped',
  idle: 'chrome.nest.idle'
}

export function nestStateWord(status: SessionStatus): string {
  return getT()(STATE_WORD[status])
}

export interface FamilyFold {
  error: number
  wait: number
  run: number
  total: number
  tally: string
}

const LOUD: Partial<Record<SessionStatus, 'error' | 'wait' | 'run'>> = {
  error: 'error',
  'awaiting-permission': 'wait',
  'awaiting-input': 'wait',
  running: 'run'
}

export function familyFold(
  children: readonly Pick<Session, 'id' | 'status'>[],
  statuses: Record<string, SessionStatus>,
  tasks: Record<string, Record<string, SessionTask>>
): FamilyFold {
  const fold = { error: 0, wait: 0, run: 0, total: children.length }
  const words = new Map<MessageKey, number>()
  for (const child of children) {
    const status = effectiveStatus(statuses[child.id] ?? child.status, tasks[child.id])
    const loud = LOUD[status]
    if (loud) fold[loud]++
    const word = STATE_WORD[status]
    words.set(word, (words.get(word) ?? 0) + 1)
  }
  const t = getT()
  return { ...fold, tally: [...words].map(([word, n]) => t('chrome.nest.tallyItem', { n, word: t(word) })).join(', ') }
}
