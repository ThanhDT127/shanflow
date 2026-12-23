// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardShownStatus } from '@shared/board/board-read'
import { BOARD_TOOL_PREFIX } from '@shared/tool-kind'

export type BoardReviewWait = { kind: 'you' } | { kind: 'session'; name: string }

type BoardEditedText = 'title' | 'description' | 'both'

export type BoardTopicFacts = { act: 'topic' } & (
  | { did: 'list'; count: number }
  | { did: 'read'; topic: string; done: number; total: number }
  | { did: 'add' | 'change'; topic: string }
  | { did: 'put'; items: number[]; topic: string }
  | { did: 'takeOut'; items: number[] }
)

export type BoardRowFacts =
  | { act: 'list'; count: number }
  | { act: 'read'; item: number; title: string }
  | { act: 'create'; item: number; title: string; topic?: string | undefined }
  | BoardTopicFacts
  | { act: 'item'; did: 'take' | 'giveUp' | 'assign' | 'offHold'; item: number; to?: { name: string } }
  | { act: 'item'; did: 'edit'; item: number; text?: BoardEditedText | undefined; type?: string | undefined; movedTo?: string | undefined }
  | { act: 'status'; item: number; status: BoardShownStatus; reason?: string | undefined }
  | { act: 'note' | 'removeOutput' | 'approve' | 'sendBack'; item: number; stage: string }
  | { act: 'finish'; item: number; stage: string; waits?: BoardReviewWait | undefined }
  | { act: 'skip' | 'moveBack'; item: number; stage: string; reason: string }
  | { act: 'open'; item?: number | undefined; shown: boolean }

type Reader = (lines: readonly string[]) => BoardRowFacts | undefined

const STATUS_BY_WORD: Readonly<Record<string, BoardShownStatus>> = { 'To do': 'todo', 'In progress': 'in_progress', Blocked: 'blocked', 'On hold': 'on_hold' }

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
  const topic = unquote(/^In the topic (".*")\.$/.exec(lines[1] ?? '')?.[1])
  return m && title !== undefined ? { act: 'create', item: Number(m[1]), title, topic } : undefined
}

function topicsFacts(lines: readonly string[]): BoardTopicFacts | undefined {
  const last = lines[lines.length - 1] ?? ''
  if (last === 'No topics.') return { act: 'topic', did: 'list', count: 0 }
  const all = /^(?:Showing \d+ of )?(\d+) topics?\.$/.exec(last)
  if (all) return { act: 'topic', did: 'list', count: Number(all[1]) }
  const one = lines.map((line) => /^Topic (".*"): (\d+) of (\d+) done(?: · \d+ on hold)?$/.exec(line)).find((hit) => hit !== null)
  const topic = unquote(one?.[1])
  return one && topic !== undefined ? { act: 'topic', did: 'read', topic, done: Number(one[2]), total: Number(one[3]) } : undefined
}

function writeTopicFacts(lines: readonly string[]): BoardTopicFacts | undefined {
  const m = first(/^(Created|Changed) the topic (".*")\.$/)(lines)
  const topic = unquote(m?.[2])
  return m && topic !== undefined ? { act: 'topic', did: m[1] === 'Created' ? 'add' : 'change', topic } : undefined
}

const itemNumbers = (text: string): number[] => text.split(', ').map((n) => Number(n.slice(1)))

function setTopicFacts(lines: readonly string[]): BoardTopicFacts | undefined {
  const out = first(/^Took (#\d+(?:, #\d+)*) out of (?:its|their) topic\.$/)(lines)
  if (out) return { act: 'topic', did: 'takeOut', items: itemNumbers(out[1]!) }
  const put = first(/^Put (#\d+(?:, #\d+)*) in the topic (".*")\.$/)(lines)
  const topic = unquote(put?.[2])
  return put && topic !== undefined ? { act: 'topic', did: 'put', items: itemNumbers(put[1]!), topic } : undefined
}

function statusFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = first(/^#(\d+) is (To do|In progress|Blocked|On hold)(?:: (".*"))?\.$/)(lines)
  return m ? { act: 'status', item: Number(m[1]), status: STATUS_BY_WORD[m[2]!]!, reason: unquote(m[3]) } : undefined
}

function heldFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = first(/^You (no longer )?hold #(\d+)\.$/)(lines)
  return m ? { act: 'item', did: m[1] ? 'giveUp' : 'take', item: Number(m[2]) } : undefined
}

function noteFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = first(/^(?:Noted \d+ outputs? on|(Removed) output \d+ from) #(\d+) in (.+)\.$/)(lines)
  return m ? { act: m[1] ? 'removeOutput' : 'note', item: Number(m[2]), stage: m[3]! } : undefined
}

function skipFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = first(/^Skipped (.+) on #(\d+): (".*")\.$/)(lines)
  const reason = unquote(m?.[3])
  return m && reason !== undefined ? { act: 'skip', item: Number(m[2]), stage: m[1]!, reason } : undefined
}

function moveBackFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = first(/^Moved #(\d+) back to (.+?): (".*")\.$/)(lines)
  const reason = unquote(m?.[3])
  return m && reason !== undefined ? { act: 'moveBack', item: Number(m[1]), stage: m[2]!, reason } : undefined
}

function assignFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = first(/^Assigned #(\d+) to (".*")\.$/)(lines)
  const name = unquote(m?.[2])
  return m && name !== undefined ? { act: 'item', did: 'assign', item: Number(m[1]), to: { name } } : undefined
}

function offHoldFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = first(/^Took #(\d+) off hold\.$/)(lines)
  return m ? { act: 'item', did: 'offHold', item: Number(m[1]) } : undefined
}

const EDITED_BY_WORDS: Readonly<Record<string, BoardEditedText>> = { title: 'title', description: 'description', 'title and description': 'both' }

function editFacts(lines: readonly string[]): BoardRowFacts | undefined {
  const m = first(/^Edited #(\d+): (?:(title and description|title|description)(?:; )?)?(?:type, now (".*"))?\.$/)(lines)
  const movedTo = /^It moved to (.+): To do, and nobody holds it\.$/.exec(lines[1] ?? '')?.[1]
  return m ? { act: 'item', did: 'edit', item: Number(m[1]), text: EDITED_BY_WORDS[m[2] ?? ''], type: unquote(m[3]), movedTo } : undefined
}

const UPDATE_READERS: readonly Reader[] = [heldFacts, assignFacts, statusFacts, noteFacts, skipFacts, moveBackFacts, editFacts, offHoldFacts]

function updateFacts(lines: readonly string[]): BoardRowFacts | undefined {
  for (const read of UPDATE_READERS) {
    const facts = read(lines)
    if (facts) return facts
  }
  return undefined
}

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
  board_open: openFacts,
  board_topics: topicsFacts,
  board_write_topic: writeTopicFacts,
  board_set_topic: setTopicFacts
}

export function boardRowFacts(tool: string | undefined, result: string): BoardRowFacts | undefined {
  if (!tool?.startsWith(BOARD_TOOL_PREFIX)) return undefined
  const read = READERS[tool.slice(BOARD_TOOL_PREFIX.length)]
  return read?.(result.trim().split('\n'))
}
