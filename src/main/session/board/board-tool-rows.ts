// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { BOARD_TOOL_PREFIX, isBoardTool } from '@shared/tool-kind'

const UPDATE_WORDS: Record<string, string> = {
  take: 'take',
  give_up: 'give up',
  status: 'set the status of',
  note: 'add a note to',
  skip: 'skip a stage of'
}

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
      return undefined
  }
}
