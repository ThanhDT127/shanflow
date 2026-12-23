// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import type { T } from '../../../i18n'
import { richT } from '../../../i18n/rich'
import { assertNever } from '../../lib/assertNever'
import { BoardItemChip } from './BoardItemChip'
import { BoardTopicChip } from './BoardTopicChip'
import type { BoardReviewWait, BoardRowFacts } from './board-row-facts'
import { boardTopicWords } from './board-topic-words'

export interface BoardRowWords {
  sentence: ReactNode
  tail?: string | undefined
  need?: boolean | undefined
  showItem?: number | null | undefined
  wraps?: boolean | undefined
}

const chip = (itemNumber: number): ReactNode => <BoardItemChip itemNumber={itemNumber} />

const titled = (title: string): ReactNode => <span className="bdt-title">{title}</span>

function createWords(t: T, { item, title, topic }: Extract<BoardRowFacts, { act: 'create' }>): BoardRowWords {
  const nodes = { item: chip(item), title: titled(title) }
  if (topic === undefined) return { sentence: richT(t, 'thread.board.create', nodes) }
  return { sentence: richT(t, 'thread.board.createInTopic', { ...nodes, topic: <BoardTopicChip name={topic} /> }), wraps: true }
}

function itemWords(t: T, facts: Extract<BoardRowFacts, { act: 'item' }>): BoardRowWords {
  if (facts.did === 'edit') return editWords(t, facts)
  return { sentence: richT(t, `thread.board.${facts.did}`, { item: chip(facts.item) }, facts.to) }
}

function editWords(t: T, { item, text, type, movedTo }: Extract<BoardRowFacts, { did: 'edit' }>): BoardRowWords {
  const tail = [
    ...(text ? [t(`thread.board.edited.${text}`)] : []),
    ...(type === undefined ? [] : [t('thread.board.edited.type', { type })]),
    ...(movedTo === undefined ? [] : [t('thread.board.edited.moved', { stage: movedTo })])
  ].join(' · ')
  return { sentence: richT(t, 'thread.board.edit', { item: chip(item) }), tail }
}

function waitWords(t: T, waits: BoardReviewWait | undefined): Pick<BoardRowWords, 'tail' | 'need'> {
  if (!waits) return {}
  if (waits.kind === 'you') return { tail: t('thread.board.waitsForYou'), need: true }
  return { tail: t('thread.board.waitsFor', { name: waits.name }) }
}

function openWords(t: T, facts: Extract<BoardRowFacts, { act: 'open' }>): BoardRowWords {
  if (!facts.shown) return { sentence: t('thread.board.openedBoard'), showItem: facts.item ?? null }
  if (facts.item === undefined) return { sentence: t('thread.board.openedBoard') }
  return { sentence: richT(t, 'thread.board.opened', { item: chip(facts.item) }) }
}

export function boardRowWords(t: T, facts: BoardRowFacts): BoardRowWords {
  switch (facts.act) {
    case 'list':
      return { sentence: t('thread.board.list'), tail: t('thread.board.items', { count: facts.count }) }
    case 'read':
      return { sentence: richT(t, 'thread.board.read', { item: chip(facts.item), title: titled(facts.title) }) }
    case 'create':
      return createWords(t, facts)
    case 'topic':
      return boardTopicWords(t, facts)
    case 'item':
      return itemWords(t, facts)
    case 'status':
      return { sentence: richT(t, 'thread.board.status', { item: chip(facts.item) }, { status: t(`board.status.${facts.status}`) }), tail: facts.reason }
    case 'note':
    case 'removeOutput':
      return { sentence: richT(t, `thread.board.${facts.act}`, { item: chip(facts.item) }), tail: facts.stage }
    case 'approve':
    case 'sendBack':
      return { sentence: richT(t, `thread.board.${facts.act}`, { item: chip(facts.item) }, { stage: facts.stage }) }
    case 'finish':
      return { sentence: richT(t, 'thread.board.finish', { item: chip(facts.item) }, { stage: facts.stage }), ...waitWords(t, facts.waits) }
    case 'skip':
    case 'moveBack':
      return { sentence: richT(t, `thread.board.${facts.act}`, { item: chip(facts.item) }, { stage: facts.stage }), tail: facts.reason }
    case 'open':
      return openWords(t, facts)
    default:
      return assertNever(facts)
  }
}
