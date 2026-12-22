// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { BoardHistoryLine, BoardItem } from '@shared/protocol'
import { useBoardHost } from '../board-host'
import { useT } from '../../../i18n'
import { relTime } from '../../lib/rel-time'
import { trace } from '../../lib/trace'
import { BOARD_HISTORY_LIMIT, boardHistoryRows } from './board-item-history'
import { useActorName } from './BoardItemNote'

const log = trace('board')

function useItemHistory(item: BoardItem): BoardHistoryLine[] {
  const host = useBoardHost()
  const [lines, setLines] = useState<BoardHistoryLine[]>([])
  const { id, updatedAt } = item
  useEffect(() => {
    let live = true
    log('item.history', { itemId: id, updatedAt })
    void host.history(id, BOARD_HISTORY_LIMIT).then((next) => live && setLines(next))
    return () => {
      live = false
    }
  }, [host, id, updatedAt])
  return lines
}

export function BoardItemHistory({ item, now }: { item: BoardItem; now: number }) {
  const t = useT()
  const nameOf = useActorName()
  const lines = useItemHistory(item)
  const [all, setAll] = useState(false)
  const { rows, total } = boardHistoryRows(lines, all)
  if (!total) return null
  return (
    <section className="bdi-sec">
      <div className="bdi-sh">{t('board-item.history.title')}</div>
      <div className="bdi-hist">
        {rows.map((line, i) => (
          <div key={`${line.at}-${i}`} className="bdi-h" data-tip={line.detail}>
            <span className="bdi-t">{relTime(line.at, now)}</span>
            <span>
              <span className="bdi-hwho">{nameOf(line.actor)}</span> · {line.action}
            </span>
          </div>
        ))}
      </div>
      {rows.length < total && (
        <button className="bdi-fold" onClick={() => setAll(true)}>
          {t('board-item.history.all', { count: total })}
        </button>
      )}
    </section>
  )
}
