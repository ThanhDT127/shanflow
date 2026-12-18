// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useSyncExternalStore } from 'react'
import type { ListTool } from './listRange'

const subs = new Set<() => void>()
let on: Partial<Record<ListTool, { item: unknown }>> = {}
const mounts = new Map<ListTool, { all: number; holding: number }>()

function subscribe(cb: () => void): () => void {
  subs.add(cb)
  return () => subs.delete(cb)
}

export function setListView(tool: ListTool, view: boolean, item?: unknown): void {
  if (!!on[tool] === view && on[tool]?.item === item) return
  on = { ...on, [tool]: view ? { item } : undefined }
  for (const cb of subs) cb()
}

const settle = (tool: ListTool): void => {
  setTimeout(() => {
    const n = mounts.get(tool)!
    if (n.all && !n.holding) setListView(tool, false)
  })
}

export function useListView(tool: ListTool, holds: boolean, item: unknown): boolean {
  useEffect(() => {
    const n = mounts.get(tool) ?? { all: 0, holding: 0 }
    mounts.set(tool, n)
    n.all++
    if (holds) n.holding++
    return () => {
      n.all--
      if (!holds) return
      n.holding--
      settle(tool)
    }
  }, [tool, holds])
  const get = (): boolean => on[tool] != null && on[tool].item === item
  const view = useSyncExternalStore(subscribe, get, get)
  useEffect(() => {
    if (holds && on[tool] && on[tool].item !== item) setListView(tool, false)
  }, [tool, holds, item])
  return view
}
