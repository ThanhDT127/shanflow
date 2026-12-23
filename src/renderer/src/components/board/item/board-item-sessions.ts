// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardActor, BoardItem } from '@shared/protocol'
import { boardItemNow } from './board-item-facts'

export type BoardSessionActor = Extract<BoardActor, { kind: 'session' }>

function itemActors(item: BoardItem): (BoardActor | undefined)[] {
  const records = Object.values(item.stages)
  return [item.createdBy, item.holder, ...records.flatMap((r) => [r.finishedBy, r.approvedBy, r.skipped?.by, ...r.sentBack.map((s) => s.by)])]
}

function knownSessionNames(item: BoardItem): Map<string, string> {
  const names = new Map<string, string>()
  for (const actor of itemActors(item)) if (actor?.kind === 'session') names.set(actor.sessionId, actor.name)
  return names
}

export function boardOtherSessions(board: Board, item: BoardItem, titles: Readonly<Record<string, string>>): BoardSessionActor[] {
  const known = knownSessionNames(item)
  const who = item.closed ? undefined : boardItemNow(board, item).who
  const named = who?.kind === 'session' ? who.sessionId : undefined
  const linked = item.links.filter((link) => link.kind === 'session').map((link) => link.ref)
  const parked = item.hold && item.holder?.kind === 'session' ? [item.holder.sessionId] : []
  return [...new Set([...parked, ...linked])]
    .filter((ref) => ref !== named)
    .map((ref) => ({ kind: 'session', sessionId: ref, name: titles[ref] ?? known.get(ref) ?? ref }))
}
