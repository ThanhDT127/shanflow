// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardCommand, BoardHistoryLine, BoardItem, BoardRefusal, BoardTopic } from '@shared/protocol'
import { BOARD_LIMITS, boardTextOverLimit } from './board-limits'
import { boardItemByNumber, boardTopicById, boardTopicOf, sameName } from './board-read'
import { boardRefusal } from './board-refusals'
import { historyLine, refuseBoard, type BoardApplied, type BoardRuling, type BoardStep } from './board-step'
import { boardTopicSymbol } from './board-topic-symbols'

type Command<K extends BoardCommand['op']> = Extract<BoardCommand, { op: K }>

const TOPIC_COLORS = 4

export function createBoardTopic(step: BoardStep, command: Command<'create_topic'>): BoardRuling {
  const { topics } = step.board
  const newest = topics.at(-1)
  const topic: BoardTopic = {
    id: step.context.newId,
    name: command.name.trim(),
    description: command.description.trim(),
    symbol: boardTopicSymbol(command.symbol),
    color: newest ? (newest.color + 1) % TOPIC_COLORS : 0
  }
  const refused = topicRefusal(topics, topic)
  return refused ? { refused } : topicsApplied(step, [...topics, topic])
}

export function editBoardTopic(step: BoardStep, command: Command<'edit_topic'>): BoardRuling {
  if (step.actor.kind === 'session' && command.name !== undefined) return refuseBoard('user_only')
  const { topics } = step.board
  const topic = boardTopicById(step.board, command.topicId)
  if (!topic) return refuseBoard('no_such_topic')
  const edited: BoardTopic = {
    ...topic,
    name: command.name?.trim() ?? topic.name,
    description: command.description?.trim() ?? topic.description,
    symbol: command.symbol ?? topic.symbol
  }
  const refused = topicRefusal(topics, edited)
  return refused ? { refused } : topicsApplied(step, topics.map((t) => (t.id === topic.id ? edited : t)))
}

export function setBoardItemsTopic(step: BoardStep, command: Command<'set_topic'>): BoardRuling {
  const { board } = step
  const topic = command.topicId === null ? undefined : boardTopicById(board, command.topicId)
  if (command.topicId !== null && !topic) return refuseBoard('no_such_topic')
  const unknown = command.itemNumbers.find((n) => !boardItemByNumber(board, n))
  if (unknown !== undefined) return refuseBoard('no_such_item', `#${unknown}`)
  const moved = board.items.filter((i) => command.itemNumbers.includes(i.number) && i.topicId !== topic?.id)
  return topicsApplied(step, board.topics, {
    items: moved.map((item) => inTopic(step, item, topic)),
    lines: moved.map((item) => regroupedLine(step, item, topic))
  })
}

export function deleteBoardTopic(step: BoardStep, command: Command<'delete_topic'>): BoardRuling {
  const { board } = step
  const topic = boardTopicById(board, command.topicId)
  if (!topic) return refuseBoard('no_such_topic')
  const freed = board.items.filter((i) => i.topicId === topic.id)
  return topicsApplied(step, board.topics.filter((t) => t.id !== topic.id), {
    items: freed.map((item) => inTopic(step, item, undefined)),
    lines: freed.map((item) => historyLine(step, item, 'Topic deleted', topic.name))
  })
}

export function foldBoardRow({ board }: BoardStep, { topicId, folded }: Command<'fold_row'>): BoardRuling {
  const others = (board.foldedRows ?? []).filter((id) => id !== topicId)
  const foldedRows = folded ? [...others, topicId] : others
  return { board: { ...board, foldedRows }, lines: [], change: { kind: 'folds', foldedRows } }
}

const inTopic = (step: BoardStep, item: BoardItem, topic: BoardTopic | undefined): BoardItem => ({
  ...item,
  topicId: topic?.id,
  updatedAt: step.context.at
})

function regroupedLine(step: BoardStep, item: BoardItem, to: BoardTopic | undefined): BoardHistoryLine {
  const from = boardTopicOf(step.board, item)
  if (!to) return historyLine(step, item, 'Taken out of its topic', from?.name)
  return from
    ? historyLine(step, item, 'Moved to another topic', `${from.name} → ${to.name}`)
    : historyLine(step, item, 'Added to a topic', to.name)
}

function topicRefusal(topics: readonly BoardTopic[], topic: BoardTopic): BoardRefusal | undefined {
  if (!topic.name) return boardRefusal('needs_name')
  if (!topic.description) return boardRefusal('needs_description')
  if (topics.some((t) => t.id !== topic.id && sameName(t.name, topic.name))) return boardRefusal('topic_exists')
  return (
    boardTextOverLimit('The name', topic.name, BOARD_LIMITS.topicNameChars) ??
    boardTextOverLimit('The description', topic.description, BOARD_LIMITS.topicDescriptionChars)
  )
}

function topicsApplied(
  step: BoardStep,
  topics: BoardTopic[],
  regrouped: { items: BoardItem[]; lines: BoardHistoryLine[] } = { items: [], lines: [] }
): BoardApplied {
  const byId = new Map(regrouped.items.map((item) => [item.id, item]))
  const items = step.board.items.map((item) => byId.get(item.id) ?? item)
  return { board: { ...step.board, topics, items }, lines: regrouped.lines, change: { kind: 'topics', topics, items: regrouped.items } }
}
