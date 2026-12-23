// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { LIST_TOGGLE_OPEN } from './ListToggle'

const PANELS = '[data-region="panel"], .dock-right, .bt-popover, .bt-float'

export function openPanelSwitcher(dir: 1 | -1): boolean {
  const at = document.activeElement
  const panel = at?.matches('webview[data-page]') ? document.querySelector('.brw') : at?.closest(PANELS)
  const btn = panel?.querySelector<HTMLElement>('[data-list-toggle]')
  if (!btn) return false
  btn.dispatchEvent(new CustomEvent(LIST_TOGGLE_OPEN, { detail: dir }))
  return true
}
