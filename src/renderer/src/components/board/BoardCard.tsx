// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { memo } from 'react'
import type { Board, BoardActor, BoardItem } from '@shared/protocol'
import { sessionEngine } from '@shared/engines'
import { ENGINE_MARK } from '../icons'
import { useT } from '../../i18n'
import { relTime } from '../lib/rel-time'
import { assertNever } from '../lib/assertNever'
import { boardCardMark, boardCardNote, boardTypeTag, type BoardCardNote } from './board-cards'
import { BoardBugGlyph } from './BoardGlyphs'
import { BoardStatusMark } from './marks/BoardStatusMark'
import { useBoard, useBoardHost, type BoardLive } from './board-host'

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
    case 'blocked':
      return <div className="bd-c3">{t('board.card.blocked', { reason: note.reason })}</div>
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

export interface BoardCardProps {
  board: Board
  item: BoardItem
  selected: boolean
  dragging: boolean
  onDragStart: (e: React.DragEvent, item: BoardItem) => void
  onDragEnd: () => void
  now?: number | undefined
}

const sameCard = (a: BoardCardProps, b: BoardCardProps): boolean =>
  a.item === b.item &&
  a.selected === b.selected &&
  a.dragging === b.dragging &&
  a.now === b.now &&
  a.board.stages === b.board.stages &&
  a.board.types === b.board.types

export const BoardCard = memo(function BoardCard({ board, item, selected, dragging, onDragStart, onDragEnd, now }: BoardCardProps) {
  const t = useT()
  const live = useLive(item.holder)
  const note = boardCardNote(board, item)
  return (
    <div
      className={`bd-card${selected ? ' sel' : ''}${dragging ? ' dragging' : ''}`}
      data-n={item.number}
      data-at={item.updatedAt}
      tabIndex={0}
      role="button"
      draggable={!item.closed}
      onDragStart={(e) => onDragStart(e, item)}
      onDragEnd={onDragEnd}
    >
      <div className="bd-c1">
        <BoardStatusMark {...boardCardMark(board, item, live === 'run')} />
        {!item.closed && <span className="vh">{t(`board.status.${item.status}`)}</span>}
        <span className="bd-ct">{item.title}</span>
      </div>
      <div className="bd-c2">
        <span className="num">#{item.number}</span>
        <TypeTag board={board} item={item} />
        {item.holder && <Holder holder={item.holder} live={live} />}
        {item.closed && now !== undefined && <span className="bd-age">{relTime(item.closed.at, now)}</span>}
      </div>
      {note && <NoteLine note={note} />}
    </div>
  )
}, sameCard)
