// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardTopic } from '@shared/protocol'
import { boardTopicCount, boardTopicIsOpen, type BoardTopicCount } from '@shared/board/board-read'

export const BOARD_TOPIC_SEARCH_FROM = 9

export interface BoardTopicRow {
  readonly topic: BoardTopic
  readonly count: BoardTopicCount
}

export interface BoardTopicList {
  readonly open: BoardTopicRow[]
  readonly finished: BoardTopicRow[]
}

export function boardTopicList(board: Board, query: string): BoardTopicList {
  const q = query.trim().toLowerCase()
  const named = (t: BoardTopic): boolean => t.name.toLowerCase().includes(q)
  const described = (t: BoardTopic): boolean => !named(t) && t.description.toLowerCase().includes(q)
  const found = [...board.topics.filter(named), ...board.topics.filter(described)]
  const rows = found.map((topic) => ({ topic, count: boardTopicCount(board, topic.id) }))
  return { open: rows.filter((r) => boardTopicIsOpen(r.count)), finished: rows.filter((r) => !boardTopicIsOpen(r.count)) }
}
