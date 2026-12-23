// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef } from 'react'
import type { Board, BoardItem } from '@shared/protocol'
import { useNow } from '../lib/useNow'
import { BoardCard } from './BoardCard'
import { useBoard } from './board-host'
import { useCardWindow } from './useCardWindow'

const noDrag = (): void => {}

export function BoardClosedCards({ board, items, className }: { board: Board; items: BoardItem[]; className: string }) {
  const listRef = useRef<HTMLDivElement>(null)
  const open = useBoard((s) => s.boardItemOpen)
  const now = useNow()
  const win = useCardWindow(listRef, items.length)
  return (
    <div ref={listRef} className={className}>
      {win.padTop > 0 && <div className="bd-pad" style={{ height: win.padTop }} />}
      {items.slice(win.first, win.end).map((item) => (
        <BoardCard key={item.number} board={board} item={item} selected={open === item.number} dragging={false} onDragStart={noDrag} now={now} />
      ))}
      {win.padBottom > 0 && <div className="bd-pad" style={{ height: win.padBottom }} />}
    </div>
  )
}
