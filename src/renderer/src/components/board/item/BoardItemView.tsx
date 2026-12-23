// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useId, useState } from 'react'
import type { Board, BoardItem, BoardTopic } from '@shared/protocol'
import { boardItemByNumber, boardItemWaitsForUser, boardTopicOf } from '@shared/board/board-read'
import { cx } from '../../controls/Button'
import { useWide } from '../../lib/placement/ListLayout'
import { relTime } from '../../lib/rel-time'
import { useNow } from '../../lib/useNow'
import { openBoardTopic } from '../board-act'
import { useBoardHost, useBoardTopicDone } from '../board-host'
import { BoardLongText } from '../BoardLongText'
import { BoardTopicMark } from '../marks/BoardTopicMark'
import { BoardFoundProvider, useItemFound } from './board-item-found'
import { BoardItemPaneHead } from './BoardItemHead'
import { BoardItemHistory } from './BoardItemHistory'
import { BoardItemNow } from './BoardItemNow'
import { BoardItemOtherSessions } from './BoardItemOtherSessions'
import { BoardItemOutputs } from './BoardItemOutputs'
import { BoardItemStages } from './BoardItemStages'
import { BoardItemType } from './BoardItemType'

const HALVES = 800

export interface BoardItemViewProps {
  board: Board
  itemNumber: number
  beside?: boolean | undefined
}

function MetaTopic({ topic }: { topic: BoardTopic }) {
  const said = `${topic.name} · ${useBoardTopicDone(topic.id)}`
  const s = useBoardHost().store.getState
  return (
    <button className="bdi-topic" aria-label={said} data-tip={said} onClick={() => openBoardTopic(s(), topic.id)}>
      <BoardTopicMark topic={topic} />
      <span>{topic.name}</span>
    </button>
  )
}

function Meta({ board, item, now }: { board: Board; item: BoardItem; now: number }) {
  const topic = boardTopicOf(board, item)
  return (
    <div className="bdi-meta">
      <BoardItemType board={board} item={item} />
      <span>{' · '}</span>
      {topic && <MetaTopic topic={topic} />}
      <span>{`${topic ? ' · ' : ''}${relTime(item.createdAt, now)}`}</span>
    </div>
  )
}

interface ItemPageProps {
  board: Board
  item: BoardItem
  beside: boolean
}

function FoundPage(props: ItemPageProps) {
  return (
    <BoardFoundProvider value={useItemFound(props.item)}>
      <ItemPage {...props} />
    </BoardFoundProvider>
  )
}

function ItemPage({ board, item, beside }: ItemPageProps) {
  const now = useNow()
  const titleId = useId()
  const [page, setPage] = useState<HTMLElement | null>(null)
  const wide = useWide(page, false, HALVES) && !beside
  const judged = boardItemWaitsForUser(board, item)
  const outputs = <BoardItemOutputs board={board} item={item} />
  return (
    <div ref={setPage} className={cx('bdi', wide && 'bdi-wide')} role="region" aria-labelledby={titleId}>
      {beside && <BoardItemPaneHead board={board} item={item} />}
      <div className="bdi-scroll">
        <div className="bdi-body">
          <div className="bdi-top">
            <h2 id={titleId} className="bdi-title">
              {item.title}
            </h2>
            <Meta board={board} item={item} now={now} />
          </div>
          <div className="bdi-left">
            <BoardItemNow board={board} item={item} now={now} />
            {judged && outputs}
            {item.description && <BoardLongText text={item.description} />}
            {!judged && outputs}
          </div>
          <div className="bdi-right">
            <BoardItemStages board={board} item={item} now={now} wide={wide} />
          </div>
          <div className="bdi-left bdi-rest">
            <BoardItemOtherSessions board={board} item={item} />
            <BoardItemHistory item={item} now={now} />
          </div>
        </div>
      </div>
    </div>
  )
}

export function BoardItemView({ board, itemNumber, beside = false }: BoardItemViewProps) {
  const item = boardItemByNumber(board, itemNumber)
  return item ? <FoundPage key={item.number} board={board} item={item} beside={beside} /> : null
}
