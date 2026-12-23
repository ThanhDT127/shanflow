// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardItem, BoardStageRecord } from '@shared/protocol'
import { boardTypeArticle } from '@shared/board/board-retype'
import { useT } from '../../../i18n'
import { relTime } from '../../lib/rel-time'
import { useLive } from '../BoardCard'
import { BoardEyeGlyph } from '../BoardGlyphs'
import { BoardStatusMark } from '../marks/BoardStatusMark'
import { boardItemMark, type BoardMark } from '../marks/board-mark'
import { boardStageThings } from './board-item-outputs'
import type { BoardStageRow } from './board-item-stages'
import { BoardItemNotes, type BoardItemNotesProps } from './BoardItemNote'
import { BoardItemOutputLine } from './BoardItemOutput'
import { BoardItemQuotes, useActorName } from './BoardItemQuote'
import { BoardItemStageMenu } from './BoardItemStageMenu'

const ROW_MARK: Record<Exclude<BoardStageRow['state'], 'current'>, BoardMark> = { done: 'done', skipped: 'skip', later: 'todo' }

function Story({ itemNumber, record, stageName, now }: BoardItemNotesProps & { now: number }) {
  const things = boardStageThings(record)
  return (
    <>
      {things.length > 0 && (
        <ul className="bdi-ol">
          {things.map((row, i) => (
            <BoardItemOutputLine key={i} itemNumber={itemNumber} row={row} />
          ))}
        </ul>
      )}
      <BoardItemNotes itemNumber={itemNumber} record={record} stageName={stageName} />
      <BoardItemQuotes record={record} now={now} />
    </>
  )
}

function Skipped({ skipped: { reason, byType } }: { skipped: NonNullable<BoardStageRecord['skipped']> }) {
  const t = useT()
  if (!byType) return <span className="bdi-m"> · {reason}</span>
  const key = byType.change === 'to' ? 'changedTo' : boardTypeArticle(byType.type) === 'an' ? 'wasAn' : 'wasA'
  return <span className="bdi-m"> · {t(`board-item.stage.${key}`, { type: byType.type })}</span>
}

function Approved({ by }: { by: NonNullable<BoardStageRecord['approvedBy']> }) {
  const t = useT()
  return <span className="bdi-m">{by.kind === 'user' ? t('board-item.stage.approvedByYou') : t('board-item.stage.approved', { name: by.name })}</span>
}

function Age({ record, now }: { record: BoardStageRecord; now: number }) {
  const t = useT()
  const nameOf = useActorName()
  if (record.finishedAt === undefined) return null
  return (
    <span className="bdi-age" data-tip={record.finishedBy && t('board-item.stage.finished', { name: nameOf(record.finishedBy) })}>
      {relTime(record.finishedAt, now)}
    </span>
  )
}

const stageHasMenu = (item: BoardItem, { used, state }: BoardStageRow): boolean =>
  used && !item.closed && (state === 'current' || !item.hold)

export function BoardItemStageRow({ board, item, row, now }: { board: Board; item: BoardItem; row: BoardStageRow; now: number }) {
  const t = useT()
  const nameOf = useActorName()
  const running = useLive(item.holder) === 'run'
  const { stage, state, record } = row
  const current = state === 'current'
  const tells = state === 'done' || state === 'skipped' || (current && !!item.closed)
  return (
    <li className={`bdi-st ${state}`}>
      <BoardStatusMark mark={current ? boardItemMark(board, item) : ROW_MARK[state]} live={current && running} />
      <div className="bdi-sth">
        <span className="bdi-stnm">
          <span>
            <b>{stage.name}</b>
            {record.skipped && <Skipped skipped={record.skipped} />}
          </span>
          {row.review && (
            <span className="bd-eyes" data-tip={t('board.stage.review', { who: nameOf(stage.reviewer) })}>
              <BoardEyeGlyph />
            </span>
          )}
          {state === 'done' && record.approvedBy && <Approved by={record.approvedBy} />}
        </span>
        <span className="bdi-end">
          {stageHasMenu(item, row) && <BoardItemStageMenu item={item} row={row} />}
          {state === 'done' && <Age record={record} now={now} />}
        </span>
      </div>
      {tells && <Story itemNumber={item.number} record={record} stageName={stage.name} now={now} />}
    </li>
  )
}
