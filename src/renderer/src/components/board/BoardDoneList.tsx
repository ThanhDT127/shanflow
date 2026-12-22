// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'
import type { Board, BoardClosed } from '@shared/protocol'
import { boardClosedItems } from '@shared/board/board-read'
import { useBoard } from './board-host'
import { useT } from '../../i18n'
import { IconButton, Segmented } from '../controls'
import { BoardCard } from './BoardCard'
import { BoardHeadGlyph } from './BoardGlyphs'
import { useCardWindow } from './useCardWindow'
import { useNow } from '../lib/useNow'

type Closed = BoardClosed['kind']

const noDrag = (): void => {}

export function BoardDoneList({ board }: { board: Board }) {
  const t = useT()
  const [kind, setKind] = useState<Closed>('done')
  const setBoardView = useBoard((s) => s.setBoardView)
  const open = useBoard((s) => s.boardItemOpen)
  const listRef = useRef<HTMLDivElement>(null)
  const now = useNow()
  const closed = boardClosedItems(board)
  const count = (k: Closed): number => closed.filter((i) => i.closed?.kind === k).length
  const items = closed.filter((i) => i.closed?.kind === kind)
  const win = useCardWindow(listRef, items.length)
  return (
    <>
      <div className="bd-donehead">
        <IconButton variant="ghost" small label={t('board.done.back')} onClick={() => setBoardView('board')}>
          <BoardHeadGlyph kind="back" />
        </IconButton>
        <Segmented<Closed>
          ariaLabel={t('board.done.kind')}
          value={kind}
          onChange={setKind}
          options={[
            { value: 'done', label: t('board.done.done', { count: count('done') }) },
            { value: 'cancelled', label: t('board.done.cancelled', { count: count('cancelled') }) }
          ]}
        />
      </div>
      <div ref={listRef} className="bd-donelist">
        {win.padTop > 0 && <div className="bd-pad" style={{ height: win.padTop }} />}
        {items.slice(win.first, win.end).map((item) => (
          <BoardCard key={item.number} board={board} item={item} selected={open === item.number} dragging={false} onDragStart={noDrag} onDragEnd={noDrag} now={now} />
        ))}
        {win.padBottom > 0 && <div className="bd-pad" style={{ height: win.padBottom }} />}
        {!items.length && <div className="bd-quiet">{t('board.done.none')}</div>}
      </div>
    </>
  )
}
