// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export type ListTool = 'changes' | 'files' | 'tasks' | 'asides' | 'browser' | 'terminal' | 'board'

export interface ListRange {
  min: number
  max: number
  opening: number
}

const EVERY_LIST: ListRange = { min: 200, max: 440, opening: 300 }

export const LIST_RANGE: Record<ListTool, ListRange> = {
  changes: EVERY_LIST,
  files: EVERY_LIST,
  tasks: EVERY_LIST,
  asides: EVERY_LIST,
  browser: EVERY_LIST,
  terminal: EVERY_LIST,
  board: EVERY_LIST
}

export interface ListWidth {
  tool: ListTool
  range: ListRange
  css: string
  set(px: number | null): void
}

export const clampList = (r: ListRange, px: number): number => Math.max(r.min, Math.min(r.max, px))
