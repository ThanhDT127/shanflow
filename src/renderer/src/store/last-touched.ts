// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
let last: Element | null = null

if (typeof window !== 'undefined')
  for (const type of ['pointerdown', 'focusin'])
    window.addEventListener(type, (e) => (last = e.target instanceof Element ? e.target : null), true)

export const lastTouched = (): Element | null => (last?.isConnected ? last : null)
