// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export type ListTool = 'changes' | 'files' | 'tasks' | 'asides' | 'browser' | 'terminal'

export interface ListRange {
  min: number
  max: number
  opening: number
}

export const LIST_RANGE: Record<ListTool, ListRange> = {
  changes: { min: 200, max: 400, opening: 280 },
  files: { min: 200, max: 400, opening: 300 },
  tasks: { min: 200, max: 400, opening: 240 },
  asides: { min: 200, max: 400, opening: 260 },
  browser: { min: 200, max: 400, opening: 236 },
  terminal: { min: 200, max: 400, opening: 240 }
}

export interface ListWidth {
  tool: ListTool
  range: ListRange
  css: string
  set(px: number | null): void
}

export const clampList = (r: ListRange, px: number): number => Math.max(r.min, Math.min(r.max, px))
