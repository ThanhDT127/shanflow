// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardTopic } from '@shared/protocol'
import { boardClosedItems, boardOpenItems, boardTopicCount, boardTopicIsOpen, type BoardTopicCount } from '@shared/board/board-read'
import { BOARD_DATA_FRAME, BOARD_LIST_MAX, boardItemLine, boardItemsTotal } from './board-tool-text'

export const BOARD_TOPICS_MAX = 50

const quote = (text: string): string => JSON.stringify(text)

const countText = ({ done, total, onHold }: BoardTopicCount): string =>
  `${done} of ${total} done${onHold ? ` · ${onHold} on hold` : ''}`

export function boardTopicsText(board: Board): string {
  if (board.topics.length === 0) return 'No topics.'
  const counted = board.topics.map((topic) => ({ topic, count: boardTopicCount(board, topic.id) }))
  const ordered = [...counted.filter((t) => boardTopicIsOpen(t.count)), ...counted.filter((t) => !boardTopicIsOpen(t.count))]
  const lines = ordered.slice(0, BOARD_TOPICS_MAX).map(({ topic, count }) => [quote(topic.name), countText(count), quote(topic.description)].join(' · '))
  const total = ordered.length
  const last = total > BOARD_TOPICS_MAX ? `Showing ${BOARD_TOPICS_MAX} of ${total} topics.` : `${total} ${total === 1 ? 'topic' : 'topics'}.`
  return [BOARD_DATA_FRAME, ...lines, last].join('\n')
}

export function boardTopicText(board: Board, topic: BoardTopic): string {
  const items = [...boardOpenItems(board), ...boardClosedItems(board)].filter((item) => item.topicId === topic.id)
  return [
    BOARD_DATA_FRAME,
    `Topic ${quote(topic.name)}: ${countText(boardTopicCount(board, topic.id))}`,
    `Description: ${quote(topic.description)}`,
    ...items.slice(0, BOARD_LIST_MAX).map((item) => boardItemLine(board, item)),
    `${boardItemsTotal(items.length)}.`
  ].join('\n')
}
