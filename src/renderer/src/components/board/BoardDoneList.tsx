// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { Board, BoardClosed } from '@shared/protocol'
import { boardClosedItems } from '@shared/board/board-read'
import { useBoard } from './board-host'
import { useT } from '../../i18n'
import { IconButton, Segmented } from '../controls'
import { BoardClosedCards } from './BoardClosedCards'
import { BoardHeadGlyph } from './BoardGlyphs'

type Closed = BoardClosed['kind']

export function BoardDoneList({ board }: { board: Board }) {
  const t = useT()
  const [kind, setKind] = useState<Closed>('done')
  const setBoardView = useBoard((s) => s.setBoardView)
  const closed = boardClosedItems(board)
  const count = (k: Closed): number => closed.filter((i) => i.closed?.kind === k).length
  const items = closed.filter((i) => i.closed?.kind === kind)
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
      {items.length ? (
        <BoardClosedCards key={kind} board={board} items={items} className="bd-donelist" />
      ) : (
        <div className="bd-donelist">
          <div className="bd-quiet">{t('board.done.none')}</div>
        </div>
      )}
    </>
  )
}
