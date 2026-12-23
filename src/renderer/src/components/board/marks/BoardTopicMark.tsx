// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardTopic } from '@shared/protocol'
import { boardTopicSymbol } from '@shared/board/board-topic-symbols'
import { BOARD_TOPIC_DRAWINGS } from './board-topic-drawings'

export function BoardTopicMark({ topic }: { topic: Pick<BoardTopic, 'symbol' | 'color'> }) {
  return (
    <svg
      className="bd-topic-mark"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ color: `var(--board-topic-${topic.color + 1})` }}
      dangerouslySetInnerHTML={{ __html: BOARD_TOPIC_DRAWINGS[boardTopicSymbol(topic.symbol)] }}
    />
  )
}
