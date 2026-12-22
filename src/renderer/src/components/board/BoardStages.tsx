// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { Board, BoardStage } from '@shared/protocol'
import { boardClosedItems } from '@shared/board/board-read'
import { useBoard } from './board-host'
import { useT } from '../../i18n'
import type { BoardStageGroup } from './board-cards'
import { BoardEyeGlyph, BoardHeadGlyph } from './BoardGlyphs'
import { BoardEmpty, BoardStageCards } from './BoardStageCards'
import type { BoardDrag } from './useBoardDrag'

function ReviewEye({ stage }: { stage: BoardStage }) {
  const t = useT()
  if (!stage.review) return null
  const who = stage.reviewer.kind === 'user' ? t('board.you') : stage.reviewer.name
  return (
    <span className="bd-eyes" data-tip={t('board.stage.review', { who })}>
      <BoardEyeGlyph />
    </span>
  )
}

export interface BoardStagesProps {
  board: Board
  groups: BoardStageGroup[]
  drag: BoardDrag
}

const showsEmpty = (board: Board, index: number): boolean => index === 0 && board.items.every((i) => i.closed)

export function BoardList({ board, groups, drag }: BoardStagesProps) {
  const t = useT()
  const [shut, setShut] = useState<Readonly<Record<string, boolean>>>({})
  const setBoardView = useBoard((s) => s.setBoardView)
  return (
    <div className="bd-list">
      {groups.map(({ stage, items }, i) => {
        const empty = !items.length && !showsEmpty(board, i)
        return (
          <section key={stage.id} className={`bd-grp${empty ? ' empty' : shut[stage.id] ? ' shut' : ''}`} data-stage={stage.id}>
            <button className="bd-grph" disabled={empty} aria-expanded={!empty && !shut[stage.id]} onClick={() => setShut({ ...shut, [stage.id]: !shut[stage.id] })}>
              <BoardHeadGlyph kind="chevron" />
              {stage.name}
              <ReviewEye stage={stage} />
              <span className="n">{items.length}</span>
            </button>
            {showsEmpty(board, i) ? <BoardEmpty /> : !empty && !shut[stage.id] && <BoardStageCards board={board} stage={stage} items={items} drag={drag} />}
          </section>
        )
      })}
      <section className="bd-grp shut">
        <button className="bd-grph" onClick={() => setBoardView('done')}>
          <BoardHeadGlyph kind="chevron" />
          {t('board.done.title')}
          <span className="n">{boardClosedItems(board).length}</span>
        </button>
      </section>
    </div>
  )
}

export function BoardColumns({ board, groups, drag }: BoardStagesProps) {
  const t = useT()
  const setBoardView = useBoard((s) => s.setBoardView)
  return (
    <div className="bd-cols">
      {groups.map(({ stage, items }, i) => {
        const strip = !items.length && !showsEmpty(board, i)
        const over = strip && drag.over?.stageId === stage.id
        return (
          <section key={stage.id} className={`bd-col${strip ? ' strip' : ''}${over ? ' over' : ''}`} data-stage={stage.id}>
            <header className="bd-colh">
              <span className="nm">{stage.name}</span>
              <ReviewEye stage={stage} />
              <span className="n">{items.length}</span>
            </header>
            {showsEmpty(board, i) ? <BoardEmpty /> : <BoardStageCards board={board} stage={stage} items={items} drag={drag} />}
          </section>
        )
      })}
      <button className="bd-col strip done" data-tip={t('board.menu.doneList')} onClick={() => setBoardView('done')}>
        <span className="bd-colh">
          <span className="nm">{t('board.done.title')}</span>
          <span className="n">{boardClosedItems(board).length}</span>
        </span>
      </button>
    </div>
  )
}
