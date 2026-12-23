// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardItem, BoardOutput, BoardOutputDraft, BoardStageRecord } from '@shared/protocol'
import { boardLinkedOutput, sameBoardOutput } from '@shared/board/board-outputs'
import { boardStageRecord } from '@shared/board/board-read'

export type BoardThing = Exclude<BoardOutputDraft, { kind: 'text' }>

export interface BoardThingRow {
  thing: BoardThing
  stages: string[]
  numbers: number[]
}

function capitalizeWord(text: string): string {
  return /^[\p{Ll}'’]+[,.;!?]?(\s|$)/u.test(text) ? text.charAt(0).toUpperCase() + text.slice(1) : text
}

export function boardNoteText(text: string, stageName: string): string {
  const named = `${stageName}: `
  return text.startsWith(named) ? capitalizeWord(text.slice(named.length)) : text
}

export const boardCommitTitle = capitalizeWord

function mergedThing(newer: BoardThing, older: BoardThing): BoardThing {
  if (newer.kind !== 'commit' || older.kind !== 'commit') return newer
  return { ...newer, sha: newer.sha.length < older.sha.length ? older.sha : newer.sha, subject: newer.subject ?? older.subject }
}

function addThing(rows: BoardThingRow[], thing: BoardThing, numbers: number[], stage?: string): void {
  const had = rows.find((row) => sameBoardOutput(row.thing, thing))
  if (!had) return void rows.push({ thing, numbers, stages: stage ? [stage] : [] })
  had.thing = mergedThing(had.thing, thing)
  had.numbers.push(...numbers)
  if (stage && !had.stages.includes(stage)) had.stages.unshift(stage)
}

function addOutputs(rows: BoardThingRow[], outputs: readonly BoardOutput[], stage?: string): BoardThingRow[] {
  for (const output of outputs) if (output.kind !== 'text') addThing(rows, output, [output.n], stage)
  return rows
}

export const boardStageThings = (record: BoardStageRecord): BoardThingRow[] => addOutputs([], record.outputs)

export function boardThingRows(board: Board, item: BoardItem): BoardThingRow[] {
  const rows: BoardThingRow[] = []
  for (const stage of [...board.stages].reverse()) addOutputs(rows, boardStageRecord(item, stage.id).outputs, stage.name)
  for (const linked of item.links.map(boardLinkedOutput)) if (linked && linked.kind !== 'text') addThing(rows, linked, [])
  return rows
}

export interface BoardRequestName {
  kind: 'merge_request' | 'pull_request'
  number?: string | undefined
}

export function boardRequestName(url: string): BoardRequestName {
  const merge = /\/merge_requests\/(\d+)/.exec(url)
  if (merge) return { kind: 'merge_request', number: `!${merge[1]}` }
  const pull = /\/pull(?:s|-requests)?\/(\d+)/.exec(url)
  return { kind: 'pull_request', number: pull ? `#${pull[1]}` : undefined }
}
