// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect, useRef, useState } from 'react'
import type { Board } from '@shared/protocol'
import { useT } from '../../i18n'
import { Field } from '../controls'
import { Tick } from '../sidebar/menu-glyphs'
import { BoardTopicMark } from './marks/BoardTopicMark'
import { BOARD_TOPIC_SEARCH_FROM, boardTopicList, type BoardTopicRow } from './board-topic-list'

function TopicRow({ row: { topic, count }, on, pick }: { row: BoardTopicRow; on: boolean; pick: () => void }) {
  const t = useT()
  return (
    <button role="menuitemcheckbox" aria-checked={on} onClick={pick}>
      <BoardTopicMark topic={topic} />
      <span className="bd-mname">{topic.name}</span>
      {on ? <Tick on /> : <span className="bd-mcount">{t('board.topic.count', { ...count })}</span>}
    </button>
  )
}

export interface BoardTopicPickerProps {
  board: Board
  picked: string | undefined
  onPick: (topicId: string) => void
}

export function BoardTopicPicker({ board, picked, onPick }: BoardTopicPickerProps) {
  const t = useT()
  const [query, setQuery] = useState('')
  const [unfolded, setUnfolded] = useState(false)
  const finishedRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (unfolded) finishedRef.current!.querySelector('button')!.focus()
  }, [unfolded])
  const { open, finished } = boardTopicList(board, query)
  const row = (r: BoardTopicRow) => <TopicRow key={r.topic.id} row={r} on={r.topic.id === picked} pick={() => onPick(r.topic.id)} />
  const folded = !unfolded && !query.trim()
  return (
    <>
      {board.topics.length >= BOARD_TOPIC_SEARCH_FROM && (
        <Field className="bd-search" aria-label={t('board.topic.find')} placeholder={t('board.topic.find')} value={query} onChange={(e) => setQuery(e.target.value)} />
      )}
      <div className="bd-picks">
        {open.map(row)}
        {finished.length > 0 && folded && (
          <button role="menuitem" className="bd-mfold" onClick={() => setUnfolded(true)}>
            <span className="bd-topic-mark" />
            {t('board.topic.fold', { count: finished.length })}
          </button>
        )}
        {finished.length > 0 && !folded && (
          <div ref={finishedRef}>
            <div className="bd-mnote">{t('board.topic.finished')}</div>
            {finished.map(row)}
          </div>
        )}
        {!open.length && !finished.length && <div className="bd-mnote">{t('board.filter.noMatches')}</div>}
      </div>
    </>
  )
}
