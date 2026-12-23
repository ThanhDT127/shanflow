// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useMemo } from 'react'
import { useStore, type ThreadItem } from '../../../store'
import { isCompaction } from '../NoticeRow'

export const COMPACTING: ThreadItem = { id: 'compacting', role: 'assistant', turnId: 'compacting', text: '', compact: {} }

const endsOnLine = (items: ThreadItem[]): boolean => items.length > 0 && isCompaction(items.at(-1)!)

export function useCompactionLine(sessionId: string, items: ThreadItem[]): { shown: ThreadItem[]; below: boolean } {
  const compacting = useStore((s) => !!s.runPhase[sessionId]?.compacting)
  const typed = useStore((s) => !!s.runPhase[sessionId]?.awaitingCompact)
  const done = useStore((s) => !!s.runPhase[sessionId]?.recompacted) && !compacting
  const idleRun = useStore((s) => !!s.runMeta[sessionId]?.idleCompact)
  const waiting = (typed || idleRun) && done && endsOnLine(items)
  const live = compacting || typed || waiting
  const shown = useMemo(() => {
    const kept = waiting ? items.slice(0, -1) : items
    return live && !idleRun ? [...kept, COMPACTING] : kept
  }, [items, waiting, live, idleRun])
  return { shown, below: live && idleRun }
}
