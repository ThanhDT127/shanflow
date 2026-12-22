// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardActor, BoardItem, BoardLink } from '@shared/protocol'

export const BOARD_LINKS_FOLDED = 3

export interface BoardLinkRow {
  kind: BoardLink['kind']
  ref: string
  name: string
  detail?: string | undefined
}

export const shortBoardSha = (sha: string): string => sha.slice(0, 7)

function itemActors(item: BoardItem): BoardActor[] {
  const records = Object.values(item.stages)
  return [
    item.createdBy,
    ...(item.holder ? [item.holder] : []),
    ...records.flatMap((r) => [r.finishedBy, r.approvedBy, r.skipped?.by, ...r.sentBack.map((s) => s.by)]),
  ].filter((a): a is BoardActor => !!a)
}

function knownSessionNames(item: BoardItem): Map<string, string> {
  const names = new Map<string, string>()
  for (const actor of itemActors(item)) if (actor.kind === 'session') names.set(actor.sessionId, actor.name)
  return names
}

function commitSubject(item: BoardItem, sha: string): string | undefined {
  for (const record of Object.values(item.stages))
    for (const out of record.outputs) if (out.kind === 'commit' && out.sha === sha && out.subject) return out.subject
  return undefined
}

export function boardLinkRows(item: BoardItem, sessionTitles: Readonly<Record<string, string>>): BoardLinkRow[] {
  const known = knownSessionNames(item)
  return item.links.map((link) => {
    switch (link.kind) {
      case 'session':
        return { ...link, name: sessionTitles[link.ref] ?? known.get(link.ref) ?? link.ref }
      case 'commit':
        return { ...link, name: shortBoardSha(link.ref), detail: commitSubject(item, link.ref) }
      case 'branch':
        return { ...link, name: link.ref }
    }
  })
}
