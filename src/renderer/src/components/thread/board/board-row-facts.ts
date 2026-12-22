// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardItemStatus } from '@shared/protocol'
import { BOARD_TOOL_PREFIX } from '@shared/tool-kind'

export type BoardReviewWait = { kind: 'you' } | { kind: 'session'; name: string }

export type BoardRowFacts =
  | { act: 'list'; count: number }
  | { act: 'read' | 'create'; item: number; title: string }
  | { act: 'take' | 'giveUp'; item: number }
  | { act: 'status'; item: number; status: BoardItemStatus; reason?: string | undefined }
  | { act: 'note' | 'approve' | 'sendBack'; item: number; stage: string }
  | { act: 'finish'; item: number; stage: string; waits?: BoardReviewWait | undefined }
  | { act: 'skip'; item: number; stage: string; reason: string }
  | { act: 'open'; item?: number | undefined; shown: boolean }

type Reader = (lines: readonly string[]) => BoardRowFacts | undefined

const STATUS_BY_WORD: Readonly<Record<string, BoardItemStatus>> = { 'To do': 'todo', 'In progress': 'in_progress', Blocked: 'blocked' }

function unquote(text: string | undefined): string | undefined {
  if (text === undefined) return undefined
  try {
    const value: unknown = JSON.parse(text)
    return typeof value === 'string' ? value : undefined
  } catch {
    return undefined
  }
}

const first = (re: RegExp) => (lines: readonly string[]): RegExpExecArray | null => re.exec(lines[0] ?? '')

function listFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const last = lines[lines.length - 1] ?? ''
  if (last === 'No items.') return { act: 'list', count: 0 }
  const m = /^(?:Showing \d+ of (\d+) items:|(\d+) items?\.$)/.exec(last)
  return m ? { act: 'list', count: Number(m[1] ?? m[2]) } : undefined
}

function readFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = lines.map((line) => /^#(\d+) (".*")$/.exec(line)).find((hit) => hit !== null)
  const title = unquote(m?.[2])
  return m && title !== undefined ? { act: 'read', item: Number(m[1]), title } : undefined
}

function createFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = first(/^Created #(\d+) (".*")\.$/)(lines)
  const title = unquote(m?.[2])
  return m && title !== undefined ? { act: 'create', item: Number(m[1]), title } : undefined
}

function statusFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = first(/^#(\d+) is (To do|In progress|Blocked)(?:: (".*"))?\.$/)(lines)
  return m ? { act: 'status', item: Number(m[1]), status: STATUS_BY_WORD[m[2]!]!, reason: unquote(m[3]) } : undefined
}

function heldFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = first(/^You (no longer )?hold #(\d+)\.$/)(lines)
  return m ? { act: m[1] ? 'giveUp' : 'take', item: Number(m[2]) } : undefined
}

function noteFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = first(/^Noted \d+ outputs? on #(\d+) in (.+)\.$/)(lines)
  return m ? { act: 'note', item: Number(m[1]), stage: m[2]! } : undefined
}

function skipFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = first(/^Skipped (.+) on #(\d+): (".*")\.$/)(lines)
  const reason = unquote(m?.[3])
  return m && reason !== undefined ? { act: 'skip', item: Number(m[2]), stage: m[1]!, reason } : undefined
}

const updateFacts: Reader = (lines) => heldFacts(lines) ?? statusFacts(lines) ?? noteFacts(lines) ?? skipFacts(lines)

function finishFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = first(/^Finished (.+) on #(\d+): (?:it waits for review by (.+)\.|it moved to .+\.|it is done\.)$/)(lines)
  if (!m) return undefined
  const reviewer = m[3]
  const waits: BoardReviewWait | undefined =
    reviewer === undefined ? undefined : reviewer === 'the user' ? { kind: 'you' } : { kind: 'session', name: reviewer }
  return { act: 'finish', item: Number(m[2]), stage: m[1]!, waits }
}

function reviewFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const back = first(/^Sent (.+) on #(\d+) back\.$/)(lines)
  if (back) return { act: 'sendBack', item: Number(back[2]), stage: back[1]! }
  const ok = first(/^Approved (.+) on #(\d+): /)(lines)
  return ok ? { act: 'approve', item: Number(ok[2]), stage: ok[1]! } : undefined
}

function openFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = first(/^Opened (?:#(\d+)|the board(?: at #(\d+))?( \(not shown: .+\))?)$/)(lines)
  if (!m) return undefined
  const item = m[1] ?? m[2]
  return { act: 'open', item: item === undefined ? undefined : Number(item), shown: !m[3] }
}

const READERS: Readonly<Record<string, Reader>> = {
  board_list: listFacts,
  board_read: readFacts,
  board_create: createFacts,
  board_update: updateFacts,
  board_finish: finishFacts,
  board_review: reviewFacts,
  board_open: openFacts
}

export function boardRowFacts(tool: string | undefined, result: string): BoardRowFacts | undefined {
  if (!tool?.startsWith(BOARD_TOOL_PREFIX)) return undefined
  const read = READERS[tool.slice(BOARD_TOOL_PREFIX.length)]
  return read?.(result.trim().split('\n'))
}
