// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PointerEvent } from 'react'

const NEVER_MS = 2 ** 31 - 1

function onPointerMove(e: PointerEvent<HTMLButtonElement>): void {
  const button = e.currentTarget
  if (!button.dataset.tipDelay || !(e.movementX || e.movementY)) return
  delete button.dataset.tipDelay
  button.dispatchEvent(new window.PointerEvent('pointerover', { bubbles: true }))
}

export const tipOnceMoved = { 'data-tip-delay': NEVER_MS, onPointerMove }
