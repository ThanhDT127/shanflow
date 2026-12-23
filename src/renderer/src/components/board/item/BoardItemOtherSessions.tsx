// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useShallow } from 'zustand/react/shallow'
import type { Board, BoardItem } from '@shared/protocol'
import { useBoard } from '../board-host'
import { useT } from '../../../i18n'
import { boardOtherSessions } from './board-item-sessions'
import { useFirst } from './BoardItemFold'
import { BoardItemSession } from './BoardItemSession'

const SHOWN = 3

export function BoardItemOtherSessions({ board, item }: { board: Board; item: BoardItem }) {
  const t = useT()
  const titles = useBoard(useShallow((s) => Object.fromEntries(s.sessions.map((x) => [x.id, x.title]))))
  const [sessions, showAll] = useFirst(boardOtherSessions(board, item, titles), SHOWN)
  if (!sessions.length) return null
  return (
    <section>
      <h3 className="bdi-sh">{t('board-item.sessions.title')}</h3>
      {sessions.map((session) => (
        <div key={session.sessionId} className="bdi-other">
          <BoardItemSession session={session} />
        </div>
      ))}
      {showAll}
    </section>
  )
}
