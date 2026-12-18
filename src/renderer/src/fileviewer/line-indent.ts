// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Line } from './highlight'

const TAB = 8

export function indentOf(line: Line): number {
  let columns = 0
  for (const ch of line.map((t) => t.text).join('')) {
    if (ch === ' ') columns++
    else if (ch === '\t') columns += TAB - (columns % TAB)
    else return columns
  }
  return columns
}
