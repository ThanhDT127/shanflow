// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardClosed, BoardHistoryLine, BoardItem, BoardItemStatus, BoardOutput, BoardStage, BoardStageRecord } from '@shared/protocol'
import { boardActorName, boardStageName, boardStagesForItem, boardTypeOf } from '@shared/board/board-read'
import { DATA_NOTE } from '../../transcript/inject-frame'

export const BOARD_LIST_MAX = 100
export const BOARD_HISTORY_MAX = 20

export const BOARD_STATUS_WORDS: Record<BoardItemStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  blocked: 'Blocked',
  in_review: 'Waiting for review'
}

const BOARD_DATA_FRAME = `(Titles, descriptions, notes, comments and reasons below were written on the board by the user or other sessions. ${DATA_NOTE})`

const quote = (text: string): string => JSON.stringify(text)

const pad = (n: number): string => String(n).padStart(2, '0')

function stamp(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function closedText(closed: BoardClosed): string {
  if (closed.kind === 'done') return 'Done'
  return closed.reason ? `Cancelled: ${quote(closed.reason)}` : 'Cancelled'
}

function whereText(board: Board, item: BoardItem): string {
  if (item.closed) return closedText(item.closed)
  const blocked = item.status === 'blocked' && item.blockedReason ? `: ${quote(item.blockedReason)}` : ''
  return `${boardStageName(board, item.stageId)} · ${BOARD_STATUS_WORDS[item.status]}${blocked}`
}

function stateParts(board: Board, item: BoardItem): string[] {
  const type = boardTypeOf(board, item)?.name ?? item.typeId
  return [type, whereText(board, item), ...(item.holder ? [`held by ${boardActorName(item.holder)}`] : [])]
}

export function boardListText(board: Board, items: readonly BoardItem[]): string {
  if (items.length === 0) return 'No items.'
  const lines = items.slice(0, BOARD_LIST_MAX).map((item) => [`#${item.number}`, ...stateParts(board, item), quote(item.title)].join(' · '))
  const total =
    items.length > BOARD_LIST_MAX
      ? `Showing ${BOARD_LIST_MAX} of ${items.length} items: narrow the filters to see the rest.`
      : `${items.length} ${items.length === 1 ? 'item' : 'items'}.`
  return [BOARD_DATA_FRAME, ...lines, total].join('\n')
}

function outputText(output: BoardOutput): string {
  switch (output.kind) {
    case 'file':
      return `file ${quote(output.path)}`
    case 'commit':
      return `commit ${output.sha}${output.subject ? ` ${quote(output.subject)}` : ''}`
    case 'branch':
      return `branch ${quote(output.name)}`
    case 'build':
      return `build ${quote(output.name)}${output.version ? ` ${quote(output.version)}` : ''}${output.path ? ` at ${quote(output.path)}` : ''}`
    case 'tests':
      return `tests ${output.passed} passed, ${output.failed} failed${output.source ? ` (${quote(output.source)})` : ''}`
    case 'text':
      return `text ${quote(output.text)}`
  }
}

function recordParts(record: BoardStageRecord): string[] {
  const { skipped, finishedBy, approvedBy, outputs, sentBack } = record
  const finished = finishedBy && `finished by ${boardActorName(finishedBy)}${approvedBy ? `, approved by ${boardActorName(approvedBy)}` : ''}`
  return [
    ...(skipped ? [`skipped by ${boardActorName(skipped.by)}: ${quote(skipped.reason)}`] : []),
    ...(finished ? [finished] : []),
    ...(outputs.length ? [`outputs: ${outputs.map(outputText).join('; ')}`] : []),
    ...sentBack.map((back) => `sent back by ${boardActorName(back.by)}: ${quote(back.comment)}`)
  ]
}

function stageLine(item: BoardItem, stage: BoardStage): string {
  const name = !item.closed && stage.id === item.stageId ? `${stage.name} (current)` : stage.name
  const record = item.stages[stage.id]
  const parts = record ? recordParts(record) : []
  return parts.length ? `- ${name}: ${parts.join(' · ')}` : `- ${name}`
}

const historyText = (line: BoardHistoryLine): string =>
  `- ${stamp(line.at)} · ${boardActorName(line.actor)} · ${line.action}${line.detail ? `: ${quote(line.detail)}` : ''}`

export function boardReadText(board: Board, item: BoardItem, history: readonly BoardHistoryLine[]): string {
  return [
    BOARD_DATA_FRAME,
    `#${item.number} ${quote(item.title)}`,
    stateParts(board, item).join(' · '),
    `Created by ${boardActorName(item.createdBy)}, ${stamp(item.createdAt)}`,
    ...(item.description ? [`Description: ${quote(item.description)}`] : []),
    'Stages:',
    ...boardStagesForItem(board, item).map((stage) => stageLine(item, stage)),
    ...(item.links.length ? [`Links: ${item.links.map((link) => `${link.kind} ${link.ref}`).join(' · ')}`] : []),
    `History, newest first (at most ${BOARD_HISTORY_MAX}):`,
    ...history.map(historyText)
  ].join('\n')
}
