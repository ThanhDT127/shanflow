// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { BoardHistoryLine, BoardItem } from '@shared/protocol'
import { boardHoldLine } from '@shared/board/board-hold'
import { useBoardHost } from '../board-host'
import { useT } from '../../../i18n'
import { relTime } from '../../lib/rel-time'
import { trace } from '../../lib/trace'
import { BoardItemEditLine } from './BoardItemEditLine'
import { BoardItemFold, useFirst } from './BoardItemFold'
import { useActorName } from './BoardItemQuote'

const LOADED = 200
const SHOWN = 20
const log = trace('board')

function useItemHistory(item: BoardItem): BoardHistoryLine[] {
  const host = useBoardHost()
  const [lines, setLines] = useState<BoardHistoryLine[]>([])
  const { id, updatedAt } = item
  useEffect(() => {
    let live = true
    log('item.history', { itemId: id, updatedAt })
    void host.history(id, LOADED).then((next) => live && setLines(next))
    return () => {
      live = false
    }
  }, [host, id, updatedAt])
  return lines
}

function Said({ line }: { line: BoardHistoryLine }) {
  const t = useT()
  const who = useActorName()(line.actor)
  if (line.was) return <BoardItemEditLine who={who} was={line.was} />
  if (line.types) return <span>{`${who} · ${t('board-item.history.type', line.types)}`}</span>
  const hold = boardHoldLine(line)
  const did = hold ? t(`board-item.history.hold.${hold}`) : line.action
  return <span>{`${who} · ${did}${hold && line.detail ? `: ${line.detail}` : ''}`}</span>
}

function HistoryLines({ lines, now }: { lines: readonly BoardHistoryLine[]; now: number }) {
  const [rows, showAll] = useFirst(lines, SHOWN)
  return (
    <>
      <div className="bdi-hlines">
        {rows.map((line, i) => (
          <div key={`${line.at}-${lines.length - i}`} className="bdi-h" data-tip={boardHoldLine(line) ? undefined : line.detail}>
            <span className="bdi-t">{relTime(line.at, now)}</span>
            <Said line={line} />
          </div>
        ))}
      </div>
      {showAll}
    </>
  )
}

export function BoardItemHistory({ item, now }: { item: BoardItem; now: number }) {
  const t = useT()
  const lines = useItemHistory(item)
  const [open, setOpen] = useState(false)
  if (!lines.length) return null
  return (
    <section className="bdi-hist">
      <BoardItemFold open={open} onClick={() => setOpen(!open)}>
        <span>
          {t('board-item.history.title')} <span className="bdi-m">{lines.length}</span>
        </span>
      </BoardItemFold>
      {open && <HistoryLines lines={lines} now={now} />}
    </section>
  )
}
