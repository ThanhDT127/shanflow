// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { Board, BoardItem } from '@shared/protocol'
import { boardItemByNumber } from '@shared/board/board-read'
import { dropBoardCard } from './board-act'
import { useBoardHost } from './board-host'
import type { BoardShape } from './board-cards'

const BOARD_MIME = 'application/x-shanflow-board-item'

export interface BoardDragOver {
  readonly stageId: string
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
  start: (e: React.DragEvent, item: BoardItem) => void
  end: () => void
  zone: (stageId: string, items: BoardItem[], first: number) => BoardZone
}

function indexAt(e: React.DragEvent<HTMLElement>, first: number): number {
  const cards = [...e.currentTarget.querySelectorAll<HTMLElement>(':scope > .bd-card:not(.dragging)')]
  return first + cards.filter((c) => {
    const r = c.getBoundingClientRect()
    return e.clientY > r.top + r.height / 2
  }).length
}

export function useBoardDrag(board: Board, shape: BoardShape): BoardDrag {
  const host = useBoardHost()
  const [dragging, setDragging] = useState<number | null>(null)
  const [over, setOver] = useState<BoardDragOver | null>(null)
  const item = dragging === null ? undefined : boardItemByNumber(board, dragging)
  const end = (): void => {
    setDragging(null)
    setOver(null)
  }
  const takes = (stageId: string): boolean => !!item && (shape === 'columns' || item.stageId === stageId)

  return {
    dragging,
    over,
    start: (e, it) => {
      e.dataTransfer.setData(BOARD_MIME, `#${it.number}`)
      e.dataTransfer.effectAllowed = 'move'
      setDragging(it.number)
    },
    end,
    zone: (stageId, items, first) => ({
      onDragOver: (e) => {
        if (!takes(stageId)) return
        e.preventDefault()
        const index = indexAt(e, first)
        if (over?.stageId !== stageId || over.index !== index) setOver({ stageId, index })
      },
      onDragLeave: (e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null) && over?.stageId === stageId) setOver(null)
      },
      onDrop: (e) => {
        if (!item || !takes(stageId)) return
        e.preventDefault()
        dropBoardCard(host.store.getState(), board, item, { stageId, items, index: indexAt(e, first), at: { x: e.clientX, y: e.clientY } })
        end()
      }
    })
  }
}
