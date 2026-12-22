// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { Board, BoardItem } from '@shared/protocol'
import { useT } from '../../../i18n'
import { relTime } from '../../lib/rel-time'
import { assertNever } from '../../lib/assertNever'
import { useLive } from '../BoardCard'
import { BoardEyeGlyph } from '../BoardGlyphs'
import { BoardStatusMark } from '../marks/BoardStatusMark'
import { boardItemMark, type BoardMark } from '../marks/board-mark'
import { boardCurrentWord, boardStageRows, type BoardStageRow } from './board-item-stages'
import { BoardItemNote, useActorName } from './BoardItemNote'
import { BoardItemStageMenu } from './BoardItemStageMenu'

const ROW_MARK: Record<Exclude<BoardStageRow['state'], 'current'>, BoardMark> = { done: 'done', skipped: 'skip', later: 'todo' }

function CurrentWord({ board, item }: { board: Board; item: BoardItem }) {
  const t = useT()
  const word = boardCurrentWord(board, item)
  switch (word.kind) {
    case 'waiting':
      return <span className="bdi-s need">{t('board-item.stage.waiting')}</span>
    case 'review':
      return <span className="bdi-s">{t('board-item.stage.inReview', { name: word.reviewer })}</span>
    case 'blocked':
      return <span className="bdi-s">{t('board-item.stage.blocked', { reason: word.reason })}</span>
    case 'status':
      return <span className="bdi-s">{t(`board.status.${word.status}`)}</span>
    default:
      return assertNever(word)
  }
}

function RowWords({ board, item, row, now }: { board: Board; item: BoardItem; row: BoardStageRow; now: number }) {
  const t = useT()
  const nameOf = useActorName()
  const { record } = row
  switch (row.state) {
    case 'done':
      return (
        <>
          {record.finishedBy && record.finishedAt !== undefined && (
            <span className="bdi-m">{t('board-item.stage.finished', { name: nameOf(record.finishedBy), time: relTime(record.finishedAt, now) })}</span>
          )}
          {record.approvedBy && <span className="bdi-m">{t('board-item.stage.approved', { name: nameOf(record.approvedBy) })}</span>}
        </>
      )
    case 'current':
      return (
        <>
          <CurrentWord board={board} item={item} />
          {item.holder && <span className="bdi-m">{nameOf(item.holder)}</span>}
        </>
      )
    case 'skipped':
      return <span className="bdi-m">{t('board-item.stage.skipped', { reason: record.skipped?.reason ?? '' })}</span>
    case 'later':
      return null
    default:
      return assertNever(row.state)
  }
}

function StageRow({ board, item, row, now, live }: { board: Board; item: BoardItem; row: BoardStageRow; now: number; live: boolean }) {
  const t = useT()
  const nameOf = useActorName()
  const [open, setOpen] = useState(row.noteOpen)
  const { record, stage } = row
  const hasNote = record.outputs.length + record.sentBack.length > 0
  const folds = row.state === 'done' && !row.noteOpen && hasNote
  return (
    <li className={`bdi-st ${row.state}`}>
      <BoardStatusMark mark={row.state === 'current' ? boardItemMark(board, item) : ROW_MARK[row.state]} live={row.state === 'current' && live} />
      <div className="bdi-sth">
        <b>{stage.name}</b>
        {row.review && (
          <span className="bd-eyes" data-tip={t('board.stage.review', { who: nameOf(stage.reviewer) })}>
            <BoardEyeGlyph />
          </span>
        )}
        <RowWords board={board} item={item} row={row} now={now} />
        {!item.closed && <BoardItemStageMenu item={item} row={row} />}
      </div>
      {folds && (
        <button className="bdi-fold" aria-expanded={open} onClick={() => setOpen(!open)}>
          {t('board-item.stage.outputs', { count: record.outputs.length })}
        </button>
      )}
      {hasNote && (open || !folds) && row.state !== 'later' && <BoardItemNote record={record} now={now} />}
    </li>
  )
}

export function BoardItemStages({ board, item, now }: { board: Board; item: BoardItem; now: number }) {
  const t = useT()
  const live = useLive(item.holder) === 'run'
  return (
    <section className="bdi-sec">
      <div className="bdi-sh">{t('board-item.stages.title')}</div>
      <ol className="bdi-line">
        {boardStageRows(board, item).map((row) => (
          <StageRow key={`${row.stage.id}-${row.state}`} board={board} item={item} row={row} now={now} live={live} />
        ))}
      </ol>
    </section>
  )
}
