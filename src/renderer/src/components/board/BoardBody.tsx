// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { KeyboardEvent, ReactNode } from 'react'
import type { Board } from '@shared/protocol'
import { SplitLayout, type ListStop } from '../lib/placement/ListLayout'
import { useListToggle } from '../lib/placement/ListToggle'
import { onEscape } from '../lib/overlay/escape'
import { BoardArea } from './BoardArea'
import { BoardChips, BoardNotice } from './BoardChips'
import { BoardForms } from './BoardForms'
import { BoardTopicBand } from './BoardTopicBand'
import { BoardActions, BoardTitle } from './BoardHead'
import { useBoard } from './board-host'
import type { BoardShape } from './board-cards'
import { BoardItemView } from './item/BoardItemView'
import { BoardItemHeadActions, BoardItemHeadTitle } from './item/BoardItemHead'

export type BoardSlide = { toggle: ReactNode; slide: ReactNode; cover: boolean }

export function useBoardItemSlide(board: Board | null | undefined, itemNumber: number | null, stop: ListStop): BoardSlide {
  const lt = useListToggle({
    itemKey: itemNumber,
    beside: stop.beside,
    onColumn: stop.wide ? stop.toggle : undefined,
    list: { items: '.bd-card', current: '.bd-card.sel', width: stop.list, body: () => board && <BoardArea board={board} /> }
  })
  return itemNumber === null ? { toggle: undefined, slide: undefined, cover: false } : lt
}

export function BoardBody({ board, guess, stop, slide }: { board: Board; guess: BoardShape; stop: ListStop; slide: ReactNode }) {
  const itemNumber = useBoard((s) => s.boardItemOpen)
  const openBoardItem = useBoard((s) => s.openBoardItem)
  const back = onEscape(() => openBoardItem(null))
  const backKey = (e: KeyboardEvent): void => {
    if (e.currentTarget.contains(e.target as Node) && !document.querySelector('.rail-menu')) back(e)
  }
  const item = itemNumber === null ? null : <BoardItemView board={board} itemNumber={itemNumber} beside={stop.beside} />
  return (
    <div className="bd-body" onKeyDown={item ? backKey : undefined}>
      {(!item || stop.beside) && <BoardTopicBand board={board} />}
      <BoardNotice />
      {(!item || stop.beside) && <BoardChips board={board} />}
      <SplitLayout tool="board" stop={stop} list={<BoardArea board={board} guess={guess} />} item={item} />
      {item && !stop.beside && slide}
      <BoardForms board={board} />
    </div>
  )
}

export function boardHead(board: Board | null | undefined, itemNumber: number | null, itemAlone: boolean): { title: ReactNode; actions: ReactNode } {
  const on = !!board?.on
  if (board && on && itemNumber !== null && itemAlone)
    return { title: <BoardItemHeadTitle board={board} itemNumber={itemNumber} />, actions: <BoardItemHeadActions board={board} itemNumber={itemNumber} /> }
  return { title: <BoardTitle board={on ? (board ?? undefined) : undefined} />, actions: on && board ? <BoardActions board={board} /> : undefined }
}
