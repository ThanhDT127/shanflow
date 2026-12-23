// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { memo } from 'react'
import type { Board, BoardActor, BoardItem, BoardTopic } from '@shared/protocol'
import { boardTopicOf } from '@shared/board/board-read'
import { sessionEngine } from '@shared/engines'
import { ENGINE_MARK } from '../icons'
import { useT, type T } from '../../i18n'
import { cx } from '../controls/Button'
import { relTime } from '../lib/rel-time'
import { assertNever } from '../lib/assertNever'
import { boardCardMark, boardCardNote, boardTypeTag, type BoardCardNote } from './board-cards'
import { BoardBugGlyph } from './BoardGlyphs'
import { BoardStatusMark } from './marks/BoardStatusMark'
import { BoardTopicMark } from './marks/BoardTopicMark'
import { openBoardTopic } from './board-act'
import { useBoard, useBoardHost, useBoardTopicDone, type BoardLive } from './board-host'

export type Live = BoardLive

export function useLive(holder: BoardActor | undefined): Live {
  const host = useBoardHost()
  return useBoard((s) => (holder?.kind === 'session' ? host.live(s, holder.sessionId) : 'idle'))
}

function Holder({ holder, live }: { holder: BoardActor; live: Live }) {
  const t = useT()
  const engine = useBoard((s) => {
    if (holder.kind !== 'session') return null
    const session = s.sessions.find((x) => x.id === holder.sessionId)
    return session ? sessionEngine(session) : 'claude'
  })
  if (holder.kind === 'user' || !engine) return <span className="bd-who"><span className="nm">{t('board.you')}</span></span>
  const Mark = ENGINE_MARK[engine]
  return (
    <span className="bd-who">
      <Mark className="bd-eng" />
      <span className="nm">{holder.name}</span>
      {live !== 'idle' && <span className={`bd-live ${live}`} data-tip={t(live === 'run' ? 'board.card.running' : 'board.card.waitsOnYou')} />}
    </span>
  )
}

function NoteLine({ note }: { note: BoardCardNote }) {
  const t = useT()
  switch (note.kind) {
    case 'waiting':
      return <div className="bd-c3 need">{t('board.card.waiting')}</div>
    case 'review':
      return <div className="bd-c3">{t('board.card.review', { name: note.reviewer })}</div>
    case 'sent_back':
      return <div className="bd-c3">{t('board.card.sentBack', { comment: note.comment })}</div>
    case 'cancelled':
      return <div className="bd-c3">{t('board.card.cancelled', { reason: note.reason })}</div>
    default:
      return assertNever(note)
  }
}

function TypeTag({ board, item }: { board: Board; item: BoardItem }) {
  const t = useT()
  const tag = boardTypeTag(board, item)
  if (tag.kind === 'default') return null
  if (tag.kind === 'bug')
    return (
      <span className="bd-type" data-tip={t('board.card.bug')} aria-label={t('board.card.bug')}>
        <BoardBugGlyph />
      </span>
    )
  return <span className="bd-type">{tag.name}</span>
}

function TopicOnCard({ topic }: { topic: BoardTopic }) {
  const opened = useBoard((s) => s.boardView === 'board' && s.boardFilter.topicId === topic.id)
  const said = `${topic.name} · ${useBoardTopicDone(topic.id)}`
  const s = useBoardHost().store.getState
  if (opened) return null
  return (
    <button
      className="bd-on"
      aria-label={said}
      data-tip={said}
      onClick={(e) => {
        e.stopPropagation()
        openBoardTopic(s(), topic.id)
      }}
      onKeyDown={(e) => e.key === 'Enter' && e.stopPropagation()}
    >
      <BoardTopicMark topic={topic} />
      <span>{topic.name}</span>
    </button>
  )
}

function stoppedWords(t: T, { closed, hold, status, blockedReason = '' }: BoardItem): string | undefined {
  if (closed) return undefined
  if (hold) return hold.reason ? t('board.card.onHold', { reason: hold.reason }) : t('board.status.on_hold')
  return status === 'blocked' ? t('board.card.blocked', { reason: blockedReason }) : undefined
}

export interface BoardCardProps {
  board: Board
  item: BoardItem
  selected: boolean
  dragging: boolean
  inRow?: boolean | undefined
  onDragStart: (e: React.DragEvent, item: BoardItem) => void
  now?: number | undefined
}

function sameTopic(a: BoardCardProps, b: BoardCardProps): boolean {
  if (a.board.topics === b.board.topics) return true
  const [was, is] = [boardTopicOf(a.board, a.item), boardTopicOf(b.board, b.item)]
  return was?.name === is?.name && was?.symbol === is?.symbol
}

const sameCard = (a: BoardCardProps, b: BoardCardProps): boolean =>
  a.item === b.item &&
  a.selected === b.selected &&
  a.dragging === b.dragging &&
  a.inRow === b.inRow &&
  a.now === b.now &&
  a.board.stages === b.board.stages &&
  a.board.types === b.board.types &&
  sameTopic(a, b)

export const BoardCard = memo(function BoardCard({ board, item, selected, dragging, inRow, onDragStart, now }: BoardCardProps) {
  const t = useT()
  const live = useLive(item.holder)
  const note = boardCardNote(board, item)
  const topic = boardTopicOf(board, item)
  const stopped = stoppedWords(t, item)
  return (
    <div
      className={cx('bd-card', selected && 'sel', dragging && 'dragging', item.hold && !item.closed && 'held')}
      data-n={item.number}
      data-at={item.updatedAt}
      data-topic={topic?.id}
      tabIndex={0}
      role="button"
      draggable={!item.closed}
      onDragStart={(e) => onDragStart(e, item)}
    >
      <div className="bd-c1">
        <BoardStatusMark {...boardCardMark(board, item, live === 'run')} tip={stopped} />
        {!item.closed && <span className="vh">{stopped ?? t(`board.status.${item.status}`)}</span>}
        <span className="bd-ct">{item.title}</span>
      </div>
      <div className="bd-c2">
        <span className="num">#{item.number}</span>
        <TypeTag board={board} item={item} />
        {topic && !inRow && <TopicOnCard topic={topic} />}
        {item.holder && <Holder holder={item.holder} live={live} />}
        {item.closed && now !== undefined && <span className="bd-age">{relTime(item.closed.at, now)}</span>}
      </div>
      {note && <NoteLine note={note} />}
    </div>
  )
}, sameCard)
