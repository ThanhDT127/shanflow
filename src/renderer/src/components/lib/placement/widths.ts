// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { PANEL_FLOOR_PX, THREAD_MIN_PX } from './mode'
import { LIST_RANGE, type ListTool, type ListWidth } from './listRange'

export type WidthSlot = 'dock' | 'float' | 'list'

const KEY = 'placementWidths'
const LIST_KEY = 'listWidths'

const keyOf = (slot: WidthSlot): string => (slot === 'list' ? LIST_KEY : KEY)

type Stored = Record<string, number>

function read(from: string): Stored {
  try {
    const v = JSON.parse(localStorage.getItem(from) ?? '{}') as unknown
    return v && typeof v === 'object' ? (v as Stored) : {}
  } catch {
    return {}
  }
}

export const widthVar = (tool: string, slot: WidthSlot): string => `--w-${tool}-${slot}`

export const toolWidth = (tool: string, slot: WidthSlot, opening: string): string => `var(${widthVar(tool, slot)}, ${opening})`

const FLOAT_ROOM = '100% - var(--main-left, 0px) - var(--dock-track, 0px)'

export const floatWidth = (tool: string, opening: string): string =>
  `max(${PANEL_FLOOR_PX}px, min(${toolWidth(tool, 'float', `min(${opening}, calc(${FLOAT_ROOM} - ${THREAD_MIN_PX}px))`)}, calc(${FLOAT_ROOM})))`

export function setToolWidth(tool: string, slot: WidthSlot, px: number | null): void {
  const all = read(keyOf(slot))
  const key = `${tool}.${slot}`
  const root = document.documentElement.style
  if (px == null) {
    delete all[key]
    root.removeProperty(widthVar(tool, slot))
  } else {
    all[key] = Math.round(px)
    root.setProperty(widthVar(tool, slot), `${Math.round(px)}px`)
  }
  localStorage.setItem(keyOf(slot), JSON.stringify(all))
}

export function restoreToolWidths(): void {
  for (const from of [KEY, LIST_KEY]) {
    for (const [key, px] of Object.entries(read(from))) {
      const [tool, slot] = key.split('.') as [string, WidthSlot]
      if (keyOf(slot) === from) document.documentElement.style.setProperty(widthVar(tool, slot), `${px}px`)
    }
  }
}

const listWidths = new Map<ListTool, ListWidth>()

export function toolListWidth(tool: ListTool): ListWidth {
  let w = listWidths.get(tool)
  if (!w) {
    const range = LIST_RANGE[tool]
    w = {
      tool,
      range,
      css: `clamp(${range.min}px, ${toolWidth(tool, 'list', `${range.opening}px`)}, ${range.max}px)`,
      set: (px) => setToolWidth(tool, 'list', px)
    }
    listWidths.set(tool, w)
  }
  return w
}

const LIST_OFF_KEY = 'listOff'

export function readListOff(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(LIST_OFF_KEY) ?? '{}') as Record<string, boolean>
  } catch {
    return {}
  }
}

export function saveListOff(off: Record<string, boolean>): void {
  localStorage.setItem(LIST_OFF_KEY, JSON.stringify(off))
}
