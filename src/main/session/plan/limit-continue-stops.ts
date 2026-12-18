// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { HistoryItem } from '@shared/protocol'

const isWall = (it: HistoryItem): boolean => it.kind === 'notice' && it.notice.kind === 'failed' && !!it.notice.planLimit

export function latestStop(items: readonly HistoryItem[]): { id?: string | undefined } | undefined {
  const last = items.findLast((it) => it.kind === 'user' || isWall(it))
  return last?.kind === 'notice' ? { id: last.id } : undefined
}

export function markAutoContinued(items: HistoryItem[], continued: Record<string, number> | undefined): HistoryItem[] {
  if (!continued) return items
  return items.map((it) => {
    const at = it.kind === 'notice' && it.id !== undefined ? continued[it.id] : undefined
    return at !== undefined && it.kind === 'notice' && it.notice.kind === 'failed'
      ? { ...it, notice: { ...it.notice, autoContinuedAt: at } }
      : it
  })
}
