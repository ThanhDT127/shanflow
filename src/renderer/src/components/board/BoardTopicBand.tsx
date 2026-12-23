// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'
import type { Board, BoardTopic } from '@shared/protocol'
import { useT } from '../../i18n'
import { RailMenu, type MenuPos } from '../sidebar/RailMenu'
import { formAt } from './board-act'
import { boardFilterTopic } from './board-filter'
import { useBoard, useBoardTopicDone } from './board-host'
import { BoardHeadGlyph } from './BoardGlyphs'
import { BoardLongText } from './BoardLongText'
import { BoardTopicMark } from './marks/BoardTopicMark'

function TopicMore({ topicId }: { topicId: string }) {
  const t = useT()
  const setBoardForm = useBoard((s) => s.setBoardForm)
  const ref = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState<MenuPos | null>(null)
  const close = (): void => setPos(null)
  return (
    <>
      <button
        ref={ref}
        className="ico-btn bd-ib"
        aria-label={t('board.topic.menu')}
        data-tip={t('board.topic.menu')}
        aria-haspopup="menu"
        aria-expanded={pos !== null}
        onClick={(e) => setPos(pos ? null : formAt(e.currentTarget, e.detail === 0))}
      >
        <BoardHeadGlyph kind="more" />
      </button>
      {pos && (
        <RailMenu pos={pos} onClose={close} alsoInside={[ref]} className="ctx-menu bd-menu">
          <button
            onClick={() => {
              close()
              setBoardForm({ kind: 'edit_topic', topicId, at: pos })
            }}
          >
            {t('board.cardMenu.edit')}
          </button>
          <div className="rail-div" />
          <button
            className="danger"
            onClick={() => {
              close()
              setBoardForm({ kind: 'delete_topic', topicId })
            }}
          >
            {t('board.topic.delete')}
          </button>
        </RailMenu>
      )}
    </>
  )
}

function Band({ topic }: { topic: BoardTopic }) {
  const t = useT()
  const setBoardFilter = useBoard((s) => s.setBoardFilter)
  const done = useBoardTopicDone(topic.id)
  return (
    <section className="bd-band" aria-label={topic.name}>
      <div className="l">
        <button className="ico-btn bd-ib" aria-label={t('board.done.back')} data-tip={t('board.done.back')} onClick={() => setBoardFilter({ topicId: null })}>
          <BoardHeadGlyph kind="back" />
        </button>
        <BoardTopicMark topic={topic} />
        <h2>{topic.name}</h2>
        <span className="c">{done}</span>
        <TopicMore topicId={topic.id} />
      </div>
      <BoardLongText text={topic.description} />
    </section>
  )
}

export function BoardTopicBand({ board }: { board: Board }) {
  const topic = useBoard((s) => (s.boardView === 'board' ? boardFilterTopic(board, s.boardFilter) : undefined))
  return topic ? <Band key={topic.id} topic={topic} /> : null
}
