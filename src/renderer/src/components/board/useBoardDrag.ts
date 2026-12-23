// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { Board, BoardItem } from '@shared/protocol'
import { boardItemByNumber, boardTopicById } from '@shared/board/board-read'
import { dropBoardCard } from './board-act'
import { useBoardHost } from './board-host'
import type { BoardShape } from './board-cards'
import { boardRowDrop, samePlace, type BoardPlace, type BoardRowDrop } from './board-moves'

const BOARD_MIME = 'application/x-shanflow-board-item'
const NO_PICTURE = document.createElement('img')
NO_PICTURE.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

export interface BoardDragOver extends BoardPlace {
  readonly index: number
}

export interface BoardZone {
  onDragOver: (e: React.DragEvent<HTMLElement>) => void
  onDragLeave: (e: React.DragEvent<HTMLElement>) => void
  onDrop: (e: React.DragEvent<HTMLElement>) => void
}

export interface BoardDrag {
  dragging: number | null
  over: BoardDragOver | null
  drop: BoardRowDrop | null
  start: (e: React.DragEvent, item: BoardItem) => void
  zone: (place: BoardPlace, items: BoardItem[], first: number) => BoardZone
}

function indexAt(e: React.DragEvent<HTMLElement>, first: number): number {
  const cards = [...e.currentTarget.querySelectorAll<HTMLElement>(':scope > .bd-card:not(.dragging)')]
  return first + cards.filter((c) => {
    const r = c.getBoundingClientRect()
    return e.clientY > r.top + r.height / 2
  }).length
}

export function useBoardDrag(board: Board, shape: BoardShape, inRows: boolean): BoardDrag {
  const host = useBoardHost()
  const [dragging, setDragging] = useState<number | null>(null)
  const [pointed, setOver] = useState<BoardDragOver | null>(null)
  const picked = dragging === null ? undefined : boardItemByNumber(board, dragging)
  const item = picked?.closed ? undefined : picked
  const over = item && pointed && (!pointed.topicId || boardTopicById(board, pointed.topicId)) ? pointed : null
  const end = (): void => {
    setDragging(null)
    setOver(null)
  }
  const takes = (stageId: string): boolean => !!item && (shape === 'columns' || item.stageId === stageId)

  return {
    dragging: item?.number ?? null,
    over,
    drop: inRows && item && over ? boardRowDrop(board, item, over) : null,
    start: (e, it) => {
      e.dataTransfer.setData(BOARD_MIME, `#${it.number}`)
      e.dataTransfer.effectAllowed = 'move'
      if (inRows) e.dataTransfer.setDragImage(NO_PICTURE, 0, 0)
      e.currentTarget.addEventListener('dragend', end, { once: true })
      setDragging(it.number)
    },
    zone: (place, items, first) => ({
      onDragOver: (e) => {
        if (!takes(place.stageId)) return
        e.preventDefault()
        const index = indexAt(e, first)
        if (!samePlace(over, place) || over?.index !== index) setOver({ ...place, index })
      },
      onDragLeave: (e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null) && samePlace(over, place)) setOver(null)
      },
      onDrop: (e) => {
        if (!item || !takes(place.stageId)) return
        e.preventDefault()
        dropBoardCard(host.store.getState(), board, item, { ...place, items, index: indexAt(e, first), at: { x: e.clientX, y: e.clientY } })
        end()
      }
    })
  }
}
