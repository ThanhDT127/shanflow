// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { formatChord, type Chord, type KeyPlatform } from '@shared/shortcuts/chord'
import { SHORTCUTS, chordsFor, type ShortcutDef, type ShortcutGroup } from '@shared/shortcuts/registry'
import type { MessageKey } from '@shared/i18n'
import { getT } from '../../i18n'
import { textRecord } from '../../i18n/lazy'

export const GROUP_TITLE: Record<ShortcutGroup, string> = textRecord({
  app: 'settings.shortcuts.group.app',
  navigation: 'settings.shortcuts.group.navigation',
  thread: 'settings.shortcuts.group.thread',
  composer: 'settings.shortcuts.group.composer',
  panels: 'settings.shortcuts.group.panels',
  lists: 'settings.shortcuts.group.lists',
  viewers: 'settings.shortcuts.group.viewers',
  terminal: 'settings.shortcuts.group.terminal',
  browser: 'settings.tab.browser',
  window: 'settings.shortcuts.group.window'
})

export interface ShortcutRow {
  id: string
  label: string
  keys: string[]
  hay: string
}

export interface ShortcutSection {
  group: ShortcutGroup
  rows: ShortcutRow[]
}

const WORDS: Array<[RegExp, string]> = [
  [/⌘|\bcommand\b/g, ' cmd '],
  [/⌃|\bcontrol\b/g, ' ctrl '],
  [/⌥|\boption\b|\bopt\b/g, ' alt '],
  [/⇧/g, ' shift '],
  [/⏎|\breturn\b/g, ' enter '],
  [/\bescape\b/g, ' esc '],
  [/−/g, '-'],
  [/\+(?=.)/g, ' ']
]

export function searchText(s: string): string {
  let out = s.toLowerCase()
  for (const [re, to] of WORDS) out = out.replace(re, to)
  return out.replace(/\s+/g, ' ').trim()
}

function keysOf(def: ShortcutDef, p: KeyPlatform, show: (c: Chord) => string): string[] {
  const chords = chordsFor(def, p)
  if (chords.length) return [...new Set(chords.map(show))]
  return def.gesture ? [def.gesture[p]] : []
}

type Tr = (key: MessageKey) => string

const shortcutLabel = (def: ShortcutDef, t: Tr = getT()): string => t(`shortcuts.${def.id}` as MessageKey)

function haystack(def: ShortcutDef, label: string): string {
  const keys = (['mac', 'win'] as const).flatMap((p) => keysOf(def, p, (c) => formatChord(c, p)))
  return searchText([label, def.label, ...(def.synonyms ?? []), ...keys].join(' '))
}

export function shortcutSections(p: KeyPlatform, show: (c: Chord) => string, t: Tr = getT()): ShortcutSection[] {
  const groups = new Map<ShortcutGroup, ShortcutRow[]>()
  for (const def of SHORTCUTS) {
    const keys = keysOf(def, p, show)
    if (def.unlisted || !keys.length) continue
    const rows = groups.get(def.group) ?? []
    const label = shortcutLabel(def, t)
    rows.push({ id: def.id, label, keys, hay: haystack(def, label) })
    groups.set(def.group, rows)
  }
  return [...groups].map(([group, rows]) => ({ group, rows }))
}
