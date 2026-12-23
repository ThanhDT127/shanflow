// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef } from 'react'
import type { Board, BoardItem, BoardStage } from '@shared/protocol'
import { boardItemByNumber, boardStageName } from '@shared/board/board-read'
import { useBoard } from './board-host'
import { useT } from '../../i18n'
import { BoardCard } from './BoardCard'
import { useDropWords } from './board-drop-words'
import { boardDropAt, boardDropLights, samePlace, type BoardPlace } from './board-moves'
import type { BoardDrag } from './useBoardDrag'
import { useCardWindow } from './useCardWindow'

function DropPlace({ board, stage, dragging }: { board: Board; stage: BoardStage; dragging: number }) {
  const words = useDropWords()
  const item = boardItemByNumber(board, dragging)!
  const drop = boardDropAt(board, item, stage.id)
  return <div className={`bd-ph${drop.kind === 'refused' ? ' no' : ''}`}>{words(drop, boardStageName(board, item.stageId), stage.name)}</div>
}

export function BoardEmpty() {
  const t = useT()
  return (
    <div className="bd-empty">
      <span>{t('board.empty.none')}</span>
      <span className="h">{t('board.empty.ask')}</span>
    </div>
  )
}

function dropHere({ over, drop }: BoardDrag, place: BoardPlace): { lit: string; index: number | null } {
  if (!over || !samePlace(over, place)) return { lit: '', index: null }
  if (drop && boardDropLights(drop)) return { lit: drop.approves ? ' to yes' : ' to', index: null }
  return { lit: '', index: drop?.stage.kind === 'refused' ? null : over.index }
}

export interface BoardStageCardsProps {
  board: Board
  stage: BoardStage
  items: BoardItem[]
  drag: BoardDrag
  topicId?: string | null | undefined
}

export function BoardStageCards({ board, stage, items, drag, topicId }: BoardStageCardsProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const open = useBoard((s) => s.boardItemOpen)
  const win = useCardWindow(listRef, items.length)
  const shown = items.slice(win.first, win.end)
  const place = { stageId: stage.id, topicId }
  const here = dropHere(drag, place)
  const own = shown.findIndex((i) => i.number === drag.dragging)
  const over = here.index === null ? -1 : here.index - win.first
  const at = own >= 0 && own <= over ? over + 1 : over
  const cards = shown.map((item) => (
    <BoardCard
      key={item.number}
      board={board}
      item={item}
      selected={open === item.number}
      dragging={drag.dragging === item.number}
      inRow={topicId !== undefined}
      onDragStart={drag.start}
    />
  ))
  if (at >= 0) cards.splice(Math.min(at, cards.length), 0, <DropPlace key="drop" board={board} stage={stage} dragging={drag.dragging!} />)
  return (
    <div ref={listRef} className={`bd-cards${here.lit}`} data-stage={stage.id} {...drag.zone(place, items, win.first)}>
      {win.padTop > 0 && <div className="bd-pad" style={{ height: win.padTop }} />}
      {cards}
      {win.padBottom > 0 && <div className="bd-pad" style={{ height: win.padBottom }} />}
    </div>
  )
}
