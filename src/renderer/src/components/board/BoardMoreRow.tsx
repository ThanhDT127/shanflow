// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../store'
import { boardReviewCount } from '../../store/board-selectors'
import { boardOnScreen } from '../../store/dock-visibility'
import { boardProjectId } from '../../store/slices/board-surface'
import { useT } from '../../i18n'
import { chordAria, chordLabel } from '../lib/chords'
import { SquareKanban } from '../icons'
import { TEST_IDS } from '../../testids'

export function openBoardPanel(): void {
  const s = useStore.getState()
  if (!s.pressHeldTool('board') && !boardOnScreen(s)) s.summonTool('board')
}

export function BoardMoreRow({ onPick }: { onPick: () => void }) {
  const t = useT()
  const count = useStore((s) => {
    const projectId = boardProjectId(s)
    const board = projectId ? s.boards[projectId] : undefined
    return board ? boardReviewCount(board) : 0
  })
  return (
    <button
      data-testid={TEST_IDS.boardMoreRow}
      aria-label={count ? t('board.more.waiting', { count }) : t('board.title')}
      aria-keyshortcuts={chordAria('board')}
      onClick={() => {
        onPick()
        openBoardPanel()
      }}
    >
      <SquareKanban />
      {t('board.title')}
      {count > 0 && <span className="key bd-need">{count}</span>}
      <span className="key">{chordLabel('board')}</span>
    </button>
  )
}
