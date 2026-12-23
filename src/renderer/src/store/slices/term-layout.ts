// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Slice } from './kit'

export const TERM_BOTTOM_OPEN = 300
export const TERM_BOTTOM_FLOOR = 150

const KEY = 'termLayout'

function readBottomH(): number {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? '{}') as { bottomH?: number }).bottomH ?? TERM_BOTTOM_OPEN
  } catch {
    return TERM_BOTTOM_OPEN
  }
}

export interface TermLayoutSlice {
  termBottomH: number
  setTermBottomH(px: number | null): void
}

export const createTermLayoutSlice: Slice<TermLayoutSlice> = (set) => ({
  termBottomH: readBottomH(),
  setTermBottomH: (px) => {
    const termBottomH = px ?? TERM_BOTTOM_OPEN
    set({ termBottomH })
    localStorage.setItem(KEY, JSON.stringify({ bottomH: termBottomH }))
  }
})
