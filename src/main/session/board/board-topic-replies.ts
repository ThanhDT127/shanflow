// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { z } from 'zod'
import type { Board, BoardCommand, BoardTopic } from '@shared/protocol'
import { boardTopicNamed } from '@shared/board/board-read'
import { boardRefusal } from '@shared/board/board-refusals'
import { BOARD_TOPIC_SYMBOLS, isBoardTopicSymbol, type BoardTopicSymbol } from '@shared/board/board-topic-symbols'
import { applyBoardTool, boardTypeIdOf, type BoardCaller } from './board-tool-call'
import type { CREATE_SHAPE, SET_TOPIC_SHAPE, TOPICS_SHAPE, WRITE_TOPIC_SHAPE } from './board-tool-defs'
import { boardTopicsText, boardTopicText } from './board-topic-text'

type CreateArgs = z.infer<z.ZodObject<typeof CREATE_SHAPE>>
type TopicsArgs = z.infer<z.ZodObject<typeof TOPICS_SHAPE>>
type WriteArgs = z.infer<z.ZodObject<typeof WRITE_TOPIC_SHAPE>>
type SetArgs = z.infer<z.ZodObject<typeof SET_TOPIC_SHAPE>>

const PUT_NEEDS_TOPIC = 'Error: op put needs a topic: its name. To take items out of theirs, use op take_out.'
const EDIT_NEEDS_CHANGE = 'Error: op edit needs a description or a symbol.'
const LIBRARY = [`Symbols: ${BOARD_TOPIC_SYMBOLS.join(', ')}.`, "board_write_topic with op 'edit' sets one."]

const quote = (text: string): string => JSON.stringify(text)

const boardOf = ({ core, projectId }: BoardCaller): Board => core.get(projectId)

export function withBoardTopic(board: Board, name: string, act: (topic: BoardTopic) => string): string {
  const topic = boardTopicNamed(board, name)
  return topic ? act(topic) : boardRefusal('no_such_topic').message
}

export function createReply(caller: BoardCaller, a: CreateArgs): string {
  const board = boardOf(caller)
  const typeId = a.type === undefined ? undefined : boardTypeIdOf(board, a.type)
  const create = (topic?: BoardTopic): string =>
    applyBoardTool(caller, { op: 'create', title: a.title, typeId, description: a.description, topicId: topic?.id }, (_board, n) =>
      [`Created #${n} ${quote(a.title)}.`, ...(topic ? [`In the topic ${quote(topic.name)}.`] : [])].join('\n')
    )
  return a.topic === undefined ? create() : withBoardTopic(board, a.topic, create)
}

export function topicsReply(caller: BoardCaller, a: TopicsArgs): string {
  const board = boardOf(caller)
  return a.topic === undefined ? boardTopicsText(board) : withBoardTopic(board, a.topic, (topic) => boardTopicText(board, topic))
}

function librarySymbol(given: string | undefined): BoardTopicSymbol | undefined {
  const name = given?.trim().toLowerCase()
  return name !== undefined && isBoardTopicSymbol(name) ? name : undefined
}

const notThere = (given: string): string => `${quote(given)} isn't in the library.`

function createTopicReply(caller: BoardCaller, a: WriteArgs): string {
  const symbol = librarySymbol(a.symbol)
  const why = a.symbol === undefined ? 'no symbol was given.' : notThere(a.symbol)
  return applyBoardTool(caller, { op: 'create_topic', name: a.name, description: a.description ?? '', symbol }, () =>
    [`Created the topic ${quote(a.name.trim())}.`, ...(symbol ? [] : [`It has the plain tag symbol: ${why}`, ...LIBRARY])].join('\n')
  )
}

function editTopicReply(caller: BoardCaller, topic: BoardTopic, a: WriteArgs): string {
  const symbol = librarySymbol(a.symbol)
  const kept = a.symbol === undefined || symbol ? [] : [`Its symbol stays as it was: ${notThere(a.symbol)}`, ...LIBRARY]
  if (a.description === undefined && !symbol) return kept.join('\n')
  return applyBoardTool(caller, { op: 'edit_topic', topicId: topic.id, description: a.description, symbol }, () =>
    [`Changed the topic ${quote(topic.name)}.`, ...kept].join('\n')
  )
}

export function writeTopicReply(caller: BoardCaller, a: WriteArgs): string {
  if (a.op === 'create') return createTopicReply(caller, a)
  if (a.description === undefined && a.symbol === undefined) return EDIT_NEEDS_CHANGE
  return withBoardTopic(boardOf(caller), a.name, (topic) => editTopicReply(caller, topic, a))
}

export function setTopicReply(caller: BoardCaller, a: SetArgs): string {
  const itemNumbers = [...new Set(a.numbers)]
  const items = itemNumbers.map((n) => `#${n}`).join(', ')
  const command = (topicId: string | null): BoardCommand => ({ op: 'set_topic', itemNumbers, topicId })
  if (a.op === 'take_out') {
    const takeOut = (): string => applyBoardTool(caller, command(null), () => `Took ${items} out of ${itemNumbers.length === 1 ? 'its' : 'their'} topic.`)
    return a.topic === undefined ? takeOut() : withBoardTopic(boardOf(caller), a.topic, takeOut)
  }
  if (a.topic === undefined) return PUT_NEEDS_TOPIC
  return withBoardTopic(boardOf(caller), a.topic, (topic) => applyBoardTool(caller, command(topic.id), () => `Put ${items} in the topic ${quote(topic.name)}.`))
}
