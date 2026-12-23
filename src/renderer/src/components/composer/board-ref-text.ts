// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export interface BoardRefTag {
  number: number
  title: string
}

export const boardRefPromptText = (tag: BoardRefTag): string => `#${tag.number} (board item "${tag.title}")`

const BOARD_REF_TEXT_RE = /#(\d+) \(board item "([^"\n]*)"\)/g

export function boardRefsIn(text: string): (BoardRefTag & { start: number; end: number })[] {
  return [...text.matchAll(BOARD_REF_TEXT_RE)].map((m) => ({
    start: m.index,
    end: m.index + m[0].length,
    number: Number(m[1]),
    title: m[2] ?? ''
  }))
}
