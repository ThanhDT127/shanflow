// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AppState } from '../keymap'
import type { Bindings } from './router'
import { browserSlot } from '../components/browser/browserSlot'
import { browserFindsHere } from '../components/browser/browserKeys'
import { findSteps, focusFindField, openFallbackFind, openFocusedFind } from './findTargets'

const MODAL_FIELD = 'input[type="search"], input[type="text"], input:not([type])'

function find(s: AppState): void {
  const el = document.activeElement
  const field = el?.closest('[aria-modal="true"]')?.querySelector<HTMLInputElement>(MODAL_FIELD)
  if (field) return focusFindField(field)
  if (openFocusedFind() || el?.closest('[aria-modal="true"], .xterm')) return
  if (browserFindsHere(s)) return s.openBrowserFind(browserSlot()!.pageId)
  openFallbackFind()
}

export const findBindings: Bindings<AppState> = {
  find: { run: find },
  ...findSteps
}
