// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { Board, BoardItem } from '@shared/protocol'
import { boardStageName } from '@shared/board/board-read'
import { docZoom } from '../../fontScale'
import { useRowDropWords } from './board-drop-words'
import type { BoardDrag } from './useBoardDrag'
import { BoardCard } from './BoardCard'

const HELD = { x: 24, y: 14 }
const still = (): void => {}

export function BoardDragGhost({ board, item, drag }: { board: Board; item: BoardItem; drag: BoardDrag }) {
  const ref = useRef<HTMLDivElement>(null)
  const words = useRowDropWords()
  useEffect(() => {
    const follow = (e: DragEvent): void => {
      const el = ref.current!
      el.style.left = `${e.clientX / docZoom() - HELD.x}px`
      el.style.top = `${e.clientY / docZoom() - HELD.y}px`
      el.style.visibility = 'visible'
    }
    document.addEventListener('dragover', follow)
    return () => document.removeEventListener('dragover', follow)
  }, [])
  const { drop, over } = drag
  const says = drop && over ? words(drop, boardStageName(board, item.stageId), boardStageName(board, over.stageId)) : ''
  const tone = drop?.stage.kind === 'refused' ? ' no' : drop?.approves ? ' yes' : ''
  return createPortal(
    <div ref={ref} className="bd-ghost" aria-hidden="true">
      <BoardCard board={board} item={item} selected={false} dragging={false} inRow onDragStart={still} />
      {says && <div className={`bd-say${tone}`}>{says}</div>}
    </div>,
    document.body
  )
}
