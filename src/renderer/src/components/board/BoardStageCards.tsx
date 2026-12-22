// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef } from 'react'
import type { Board, BoardItem, BoardStage } from '@shared/protocol'
import { boardItemByNumber, boardStageName } from '@shared/board/board-read'
import { useBoard } from './board-host'
import { useT } from '../../i18n'
import { Button } from '../controls'
import { assertNever } from '../lib/assertNever'
import { BoardCard } from './BoardCard'
import { boardDropAt, type BoardDrop } from './board-moves'
import type { BoardDrag } from './useBoardDrag'
import { useCardWindow } from './useCardWindow'

function useDropWords(): (drop: BoardDrop, from: string, to: string) => string {
  const t = useT()
  return (drop, from, to) => {
    switch (drop.kind) {
      case 'reorder':
        return ''
      case 'move':
        return drop.back ? t('board.drop.reopens', { stage: to }) : t('board.drop.finish', { stage: from })
      case 'finish':
        return t('board.drop.finish', { stage: from })
      case 'approves':
        return t('board.drop.approves', { stage: drop.stageName })
      case 'refused':
        return drop.reason === 'one_stage_at_a_time' ? t('board.drop.oneStage') : t('board.drop.refused')
      default:
        return assertNever(drop)
    }
  }
}

function DropPlace({ board, stage, dragging }: { board: Board; stage: BoardStage; dragging: number }) {
  const words = useDropWords()
  const item = boardItemByNumber(board, dragging)!
  const drop = boardDropAt(board, item, stage.id)
  return <div className={`bd-ph${drop.kind === 'refused' ? ' no' : ''}`}>{words(drop, boardStageName(board, item.stageId), stage.name)}</div>
}

export function BoardEmpty() {
  const t = useT()
  const setBoardNewOpen = useBoard((s) => s.setBoardNewOpen)
  return (
    <div className="bd-empty">
      <span>{t('board.empty.none')}</span>
      <Button variant="primary" onClick={() => setBoardNewOpen(true)}>
        {t('board.empty.new')}
      </Button>
      <span className="h">{t('board.empty.ask')}</span>
    </div>
  )
}

export interface BoardStageCardsProps {
  board: Board
  stage: BoardStage
  items: BoardItem[]
  drag: BoardDrag
}

export function BoardStageCards({ board, stage, items, drag }: BoardStageCardsProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const open = useBoard((s) => s.boardItemOpen)
  const win = useCardWindow(listRef, items.length)
  const shown = items.slice(win.first, win.end)
  const own = shown.findIndex((i) => i.number === drag.dragging)
  const over = drag.over?.stageId === stage.id ? drag.over.index - win.first : -1
  const at = own >= 0 && own <= over ? over + 1 : over
  const cards = shown.map((item) => (
    <BoardCard
      key={item.number}
      board={board}
      item={item}
      selected={open === item.number}
      dragging={drag.dragging === item.number}
      onDragStart={drag.start}
      onDragEnd={drag.end}
    />
  ))
  if (at >= 0) cards.splice(Math.min(at, cards.length), 0, <DropPlace key="drop" board={board} stage={stage} dragging={drag.dragging!} />)
  return (
    <div ref={listRef} className="bd-cards" {...drag.zone(stage.id, items, win.first)}>
      {win.padTop > 0 && <div className="bd-pad" style={{ height: win.padTop }} />}
      {cards}
      {win.padBottom > 0 && <div className="bd-pad" style={{ height: win.padBottom }} />}
    </div>
  )
}
