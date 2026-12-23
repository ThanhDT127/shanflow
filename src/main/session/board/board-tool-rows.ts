// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { BOARD_TOOL_PREFIX, isBoardTool } from '@shared/tool-kind'

const UPDATE_WORDS: Record<string, string> = {
  take: 'take',
  give_up: 'give up',
  assign: 'assign',
  status: 'set the status of',
  note: 'add a note to',
  remove_output: 'remove an output from',
  skip: 'skip a stage of',
  move_back: 'move back',
  edit: 'edit',
  put_on_hold: 'put on hold',
  take_off_hold: 'take off hold'
}

const topicWords = (name: unknown): string => (typeof name === 'string' ? `the topic ${JSON.stringify(name)}` : 'a topic')

const itemsWords = (numbers: unknown): string =>
  Array.isArray(numbers) && numbers.length > 0 ? numbers.map((n) => `#${String(n)}`).join(', ') : 'items'

export const boardLabel = (toolName: string): string | undefined => (isBoardTool(toolName) ? 'Board' : undefined)

export function boardSubtitle(toolName: string, input: Record<string, unknown>): string | undefined {
  if (!isBoardTool(toolName)) return undefined
  const item = typeof input.number === 'number' ? `#${input.number}` : 'an item'
  switch (toolName.slice(BOARD_TOOL_PREFIX.length)) {
    case 'board_list':
      return 'list items'
    case 'board_read':
      return `read ${item}`
    case 'board_create':
      return typeof input.title === 'string' ? `add ${JSON.stringify(input.title)}` : 'add an item'
    case 'board_update':
      return `${UPDATE_WORDS[String(input.op)] ?? 'change'} ${item}`
    case 'board_finish':
      return `finish a stage of ${item}`
    case 'board_review':
      return `${input.verdict === 'send_back' ? 'send back' : 'approve'} ${item}`
    case 'board_open':
      return typeof input.number === 'number' ? `open ${item}` : 'open the board'
    default:
      return topicSubtitle(toolName.slice(BOARD_TOOL_PREFIX.length), input)
  }
}

function topicSubtitle(tool: string, input: Record<string, unknown>): string | undefined {
  switch (tool) {
    case 'board_topics':
      return input.topic === undefined ? 'list topics' : `read ${topicWords(input.topic)}`
    case 'board_write_topic':
      return `${input.op === 'edit' ? 'change' : 'add'} ${topicWords(input.name)}`
    case 'board_set_topic':
      return input.op === 'take_out' ? `take ${itemsWords(input.numbers)} out of a topic` : `add ${itemsWords(input.numbers)} to ${topicWords(input.topic)}`
    default:
      return undefined
  }
}
