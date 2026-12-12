// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { MessageKey } from '@shared/i18n'
import { getT } from '../../i18n'
import { fileHit, hit, type Hit } from './match'
import type { Row } from './commandRows'
import type { PaletteScope } from '../../store/slices/shell'

export type Scope = PaletteScope

export interface Group {
  label: string
  hits: Hit<Row>[]
}

export interface Lists {
  recentFiles: Row[]
  found: Row[]
  pasted: Row | null
  here: Row[]
  open: Row[]
  more: Row[]
  waiting: Row[]
  recent: Row[]
  workspaces: Row[]
}

export const SCOPES: readonly { id: Scope; name: MessageKey; placeholder: MessageKey; sigil?: string }[] = [
  { id: 'all', name: 'chrome.palette.scope.all', placeholder: 'chrome.palette.placeholder.all' },
  { id: 'sessions', name: 'chrome.palette.scope.sessions', placeholder: 'chrome.palette.placeholder.sessions', sigil: '#' },
  { id: 'actions', name: 'chrome.palette.scope.actions', placeholder: 'chrome.palette.placeholder.actions' },
  { id: 'files', name: 'chrome.palette.scope.files', placeholder: 'chrome.palette.placeholder.files', sigil: '@' }
]

const SCOPE_LABEL = { actions: 'chrome.palette.scope.actions', sessions: 'chrome.palette.scope.sessions' } as const

const plain = (rows: Row[]): Hit<Row>[] => rows.map((row) => ({ row, s: 0 }))

export const FILES_SHOWN = 200

function ranked(rows: Row[], q: string, cap: number, how: (r: Row, q: string) => Hit<Row> | null = hit): Hit<Row>[] {
  const hits = rows.map((r) => how(r, q)).filter((h) => h !== null)
  return hits.sort((a, b) => b.s - a.s).slice(0, cap)
}

function resting(scope: Scope, l: Lists, actions: Row[], sessions: Row[]): Group[] {
  const t = getT()
  const groups =
    scope === 'all'
      ? [
          { label: t('chrome.palette.group.recentFiles'), hits: plain(l.recentFiles.slice(0, 4)) },
          { label: t('chrome.palette.scope.actions'), hits: plain(l.open) },
          { label: t('chrome.palette.group.recentSessions'), hits: plain([...l.waiting, ...l.recent.slice(0, 3)]) }
        ]
      : scope === 'files'
        ? [{ label: t('chrome.palette.group.recentFiles'), hits: plain(l.recentFiles.slice(0, 8)) }]
        : [{ label: t(SCOPE_LABEL[scope]), hits: plain({ actions, sessions }[scope]) }]
  return groups.filter((g) => g.hits.length)
}

export function paletteGroups(q: string, scope: Scope, l: Lists): Group[] {
  const all = scope === 'all'
  const t = getT()
  if (l.pasted && (all || scope === 'files')) return [{ label: t('chrome.palette.scope.files'), hits: plain([l.pasted]) }]
  const actions = [...l.here, ...l.open, ...l.more]
  const sessions = [...l.waiting, ...l.recent]
  if (!q) return resting(scope, l, actions, sessions)
  const cap = (n: number): number => (all ? n : Infinity)
  const groups: (Group & { scope: Scope })[] = [
    { label: t('chrome.palette.scope.files'), scope: 'files', hits: ranked(all && q.length < 2 ? [] : l.found, q, all ? 5 : FILES_SHOWN, fileHit) },
    { label: t('chrome.palette.scope.actions'), scope: 'actions', hits: ranked(actions, q, cap(8)) },
    { label: t('chrome.palette.scope.sessions'), scope: 'sessions', hits: ranked(sessions, q, cap(8)) },
    { label: t('chrome.palette.group.workspaces'), scope: 'all', hits: ranked(l.workspaces, q, 8) }
  ]
  return groups
    .filter((g) => g.hits.length && (all || g.scope === scope))
    .sort((a, b) => b.hits[0]!.s - a.hits[0]!.s)
    .map(({ label, hits }) => ({ label, hits }))
}
