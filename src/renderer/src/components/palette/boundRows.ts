// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { MessageKey } from '@shared/i18n'
import { shortcut } from '@shared/shortcuts/registry'
import { bindings, type AppState } from '../../keymap'
import { useStore } from '../../store'
import { getT } from '../../i18n'
import { chordLabel } from '../lib/chords'
import type { Row } from './commandRows'

export function runBound(id: string): void {
  const s = useStore.getState()
  const b = bindings[id]!
  if (!b.when || b.when(s)) b.run(s)
}

const inSession = (s: AppState): boolean => s.view === 'session' && !!s.activeId
const hasComposer = (s: AppState): boolean => s.view === 'session' || s.view === 'new'
const always = (): boolean => true

const ROWS: ReadonlyArray<[id: string, label: MessageKey, shown: (s: AppState) => boolean]> = [
  ['waiting', 'chrome.palette.waiting', always],
  ['addProject', 'chrome.palette.addProject', always],
  ['archive', 'chrome.palette.archive', inSession],
  ['revealSession', 'chrome.palette.revealSession', always],
  ['jumpPrompt', 'chrome.palette.jumpPrompt', inSession],
  ['mode', 'chrome.palette.mode', hasComposer],
  ['model', 'chrome.palette.model', hasComposer],
  ['effort', 'chrome.palette.effort', hasComposer],
  ['browserBack', 'chrome.palette.back', always],
  ['browserForward', 'chrome.palette.forward', always],
  ['workspace.prev', 'chrome.palette.prevWorkspace', (s) => s.workspaces.length > 1],
  ['workspace.next', 'chrome.palette.nextWorkspace', (s) => s.workspaces.length > 1]
]

export function boundRows(s: AppState): Row[] {
  const t = getT()
  return ROWS.filter(([, , shown]) => shown(s)).map(([id, label]) => {
    const key = chordLabel(id)
    return { id, label: t(label), words: shortcut(id)?.synonyms, run: () => runBound(id), ...(key ? { key } : {}) }
  })
}
