// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { useStore } from '../../store'
import { revealSession } from '../../session-nav'

type AppState = ReturnType<typeof useStore.getState>

const press = (el: HTMLElement, key: string, shiftKey = false): boolean =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }))

export function openGroupMenu(s: AppState): void {
  revealSession(s, (row) => {
    press(row, 'F10', true)
    requestAnimationFrame(() => {
      const trigger = document.querySelector<HTMLElement>('.rail-sub.rm-group > .rail-sub-trigger')
      if (!trigger) return
      trigger.focus()
      press(trigger, 'ArrowRight')
    })
  })
}

export function openDeleteSheet(s: AppState): void {
  revealSession(s, (row) => {
    press(row, 'F10', true)
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.rail-menu > button.danger')?.click())
  })
}
