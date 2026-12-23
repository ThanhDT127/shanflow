// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardActor, BoardHistoryLine, BoardItem, BoardItemText } from '@shared/protocol'
import { boardActorName } from '@shared/board/board-read'

export type BoardTextField = keyof BoardItemText

export const BOARD_TEXT_FIELDS: readonly BoardTextField[] = ['title', 'description']

interface Written {
  by: BoardActor
  at: number
}

const pad = (n: number): string => String(n).padStart(2, '0')

export function boardStamp(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const changedField = ({ action, was }: BoardHistoryLine, field: BoardTextField): boolean =>
  was ? was[field] !== undefined : action === 'Edited'

function writtenNewestFirst(item: BoardItem, history: readonly BoardHistoryLine[], field: BoardTextField): Written[] {
  const edits = history.filter((line) => changedField(line, field))
  const first = edits.filter((line) => line.was).at(-1)?.was?.[field] ?? item[field]
  const created = first ? [{ by: item.createdBy, at: item.createdAt }] : []
  return [...edits.map(({ actor, at }) => ({ by: actor, at })), ...created]
}

export function boardUserTextLines(item: BoardItem, history: readonly BoardHistoryLine[]): string[] {
  return BOARD_TEXT_FIELDS.flatMap((field) => {
    const written = writtenNewestFirst(item, history, field)
    const byUser = written.find(({ by }) => by.kind === 'user')
    const latest = written[0]
    if (!byUser || !latest) return []
    const since = latest === byUser ? '' : ` Changed since by ${boardActorName(latest.by)}, ${boardStamp(latest.at)}.`
    return [`${field === 'title' ? 'Title' : 'Description'}: last changed by the user, ${boardStamp(byUser.at)}.${since}`]
  })
}

export function boardUserTextReplaced(before: BoardItem, history: readonly BoardHistoryLine[], fields: readonly BoardTextField[]): string[] {
  return fields.flatMap((field) => {
    const latest = writtenNewestFirst(before, history, field)[0]
    if (latest?.by.kind !== 'user') return []
    return [`The ${field} you replaced was last changed by the user, ${boardStamp(latest.at)}. The old text is in its board_read history.`]
  })
}
