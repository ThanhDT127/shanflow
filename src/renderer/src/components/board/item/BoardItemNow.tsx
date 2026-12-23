// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import type { Board, BoardActor, BoardClosed, BoardItem } from '@shared/protocol'
import { boardStageName, boardStageRecord } from '@shared/board/board-read'
import { useT } from '../../../i18n'
import { relTime } from '../../lib/rel-time'
import { useLive } from '../BoardCard'
import { BoardProse } from '../BoardProse'
import { BoardStatusMark } from '../marks/BoardStatusMark'
import { boardItemMark, type BoardMark } from '../marks/board-mark'
import { boardItemNow, boardNowKey, type BoardNow } from './board-item-facts'
import { BoardItemHold } from './BoardItemHold'
import { BoardItemNotes } from './BoardItemNote'
import { BoardItemQuotes } from './BoardItemQuote'
import { BoardItemReply } from './BoardItemReply'
import { BoardItemReview } from './BoardItemReview'
import { BoardItemSession } from './BoardItemSession'

const GROUND: Partial<Record<BoardNow['is'], string>> = { waiting: ' bdi-rev', blocked: ' bdi-stop', on_hold: ' bdi-stop' }

interface NowLineProps {
  mark: BoardMark
  live?: boolean | undefined
  who?: BoardActor | undefined
  since: number | undefined
  now: number
  children: ReactNode
}

function NowLine({ mark, live, who, since, now, children }: NowLineProps) {
  return (
    <div className="bdi-nl">
      <BoardStatusMark mark={mark} live={live} />
      <div className="bdi-nw">
        <span className="bdi-w">{children}</span>
        {(who || since !== undefined) && (
          <span className="bdi-who">
            {who && <Who who={who} />}
            {since !== undefined && <span className="bdi-age">{relTime(since, now)}</span>}
          </span>
        )}
      </div>
    </div>
  )
}

function Who({ who }: { who: BoardActor }) {
  const t = useT()
  return who.kind === 'session' ? <BoardItemSession session={who} /> : <span className="bdi-s">{t('board.you')}</span>
}

function ClosedNow({ closed, now }: { closed: BoardClosed; now: number }) {
  const t = useT()
  const done = closed.kind === 'done'
  return (
    <section className="bdi-now">
      <NowLine mark={done ? 'done' : 'cancelled'} since={closed.at} now={now}>
        <b>{t(done ? 'board.done.title' : 'board-item.now.cancelled')}</b>
      </NowLine>
      {closed.reason && <BoardProse className="bdi-why" text={closed.reason} />}
    </section>
  )
}

function StageWords({ item, stageName, now }: { item: BoardItem; stageName: string; now: number }) {
  const record = boardStageRecord(item, item.stageId)
  const { sentBack, replies, outputs } = record
  if (!sentBack.length && !replies?.length && !outputs.some((o) => o.kind === 'text')) return null
  return (
    <div className="bdi-words">
      <BoardItemQuotes record={record} now={now} />
      <BoardItemNotes itemNumber={item.number} record={record} stageName={stageName} />
    </div>
  )
}

function OpenNow({ board, item, now }: { board: Board; item: BoardItem; now: number }) {
  const t = useT()
  const live = useLive(item.holder) === 'run'
  const { is, who, since, why } = boardItemNow(board, item)
  const under = item.hold ? boardItemNow(board, { ...item, hold: undefined }) : { is, who }
  const stageName = boardStageName(board, item.stageId)
  const word = t(boardNowKey(is))
  return (
    <>
      <section className={`bdi-now${GROUND[is] ?? ''}`} aria-label={`${stageName} · ${word}`}>
        <NowLine mark={boardItemMark(board, item)} live={live} who={who} since={since} now={now}>
          <b>{stageName}</b> · {word}
        </NowLine>
        {why && <BoardProse className="bdi-why" text={why} />}
        {item.hold && <BoardItemHold item={item} was={under.is} />}
        <BoardItemReply item={item} />
        {under.is === 'waiting' && <BoardItemReview item={item} tell={under.who?.kind === 'session' ? under.who.name : undefined} />}
      </section>
      <StageWords item={item} stageName={stageName} now={now} />
    </>
  )
}

export function BoardItemNow({ board, item, now }: { board: Board; item: BoardItem; now: number }) {
  return item.closed ? <ClosedNow closed={item.closed} now={now} /> : <OpenNow board={board} item={item} now={now} />
}
