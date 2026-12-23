// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AppState } from '../keymap'

const MODAL = '[aria-modal="true"]:not(.ladder-popover)'

const ON_ANY_MODAL = new Set(['close', 'find', 'zoomIn', 'zoomOut', 'zoomReset'])

const OWN_CHORDS: Record<string, (s: AppState) => boolean> = {
  palette: (s) => s.commandPalette,
  quickOpen: (s) => s.commandPalette,
  goToSession: (s) => s.commandPalette,
  findAction: (s) => s.commandPalette,
  settings: (s) => s.settingsOpen,
  shortcuts: (s) => s.settingsOpen
}

export function modalAllows(id: string, s: AppState): boolean {
  if (!document.querySelector(MODAL)) return true
  return ON_ANY_MODAL.has(id) || !!OWN_CHORDS[id]?.(s)
}
