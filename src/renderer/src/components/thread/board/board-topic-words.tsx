// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment, type ReactNode } from 'react'
import type { T } from '../../../i18n'
import { richT } from '../../../i18n/rich'
import { BoardItemChip } from './BoardItemChip'
import { BoardTopicChip } from './BoardTopicChip'
import type { BoardTopicFacts } from './board-row-facts'
import type { BoardRowWords } from './board-row-words'

const chips = (itemNumbers: readonly number[]): ReactNode =>
  itemNumbers.map((n, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <BoardItemChip itemNumber={n} />
    </Fragment>
  ))

export function boardTopicWords(t: T, facts: BoardTopicFacts): BoardRowWords {
  switch (facts.did) {
    case 'list':
      return { sentence: t('thread.board.topics'), tail: t('thread.board.topicCount', { count: facts.count }) }
    case 'read':
      return {
        sentence: richT(t, 'thread.board.readTopic', { topic: <BoardTopicChip name={facts.topic} /> }),
        tail: t('thread.board.topicDone', { done: facts.done, total: facts.total }),
        wraps: true
      }
    case 'add':
      return { sentence: richT(t, 'thread.board.addTopic', { topic: <BoardTopicChip name={facts.topic} /> }), wraps: true }
    case 'change':
      return { sentence: richT(t, 'thread.board.changeTopic', { topic: <BoardTopicChip name={facts.topic} /> }), wraps: true }
    case 'put':
      return {
        sentence: richT(t, 'thread.board.putInTopic', { items: chips(facts.items), topic: <BoardTopicChip name={facts.topic} /> }),
        wraps: true
      }
    case 'takeOut':
      return { sentence: richT(t, 'thread.board.takeOut', { items: chips(facts.items) }, { count: facts.items.length }), wraps: true }
  }
}
