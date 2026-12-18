// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useSyncExternalStore } from 'react'
import { readListOff, saveListOff } from './widths'
import type { ListTool } from './listRange'

export type { ListTool }
export type WidePlacement = 'popover' | 'float' | 'dock' | 'full' | 'window' | 'bottom'

const subs = new Set<() => void>()
let off = readListOff()

function subscribe(cb: () => void): () => void {
  subs.add(cb)
  return () => subs.delete(cb)
}

export function toggleListOff(tool: ListTool, placement: WidePlacement): void {
  const k = `${tool}:${placement}`
  off = { ...readListOff(), [k]: !off[k] }
  saveListOff(off)
  for (const cb of subs) cb()
}

export function useListOff(tool: ListTool, placement: WidePlacement): boolean {
  const get = (): boolean => !!off[`${tool}:${placement}`]
  return useSyncExternalStore(subscribe, get, get)
}
