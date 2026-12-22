// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../../store'
import { boardOnScreen } from '../../../store/dock-visibility'
import { openBoardAtItem } from '../../composer/board-ref-store'
import { activateProps } from '../../lib/activate'
import { useT } from '../../../i18n'

export function showBoard(itemNumber: number | undefined): void {
  if (itemNumber !== undefined) return openBoardAtItem(itemNumber)
  const s = useStore.getState()
  if (!s.pressHeldTool('board') && !boardOnScreen(s)) s.summonTool('board')
}

export function BoardItemChip({ itemNumber }: { itemNumber: number }) {
  const t = useT()
  return (
    <span className="bdt-chip" data-tip={t('thread.board.chipTip', { n: itemNumber })} {...activateProps(() => openBoardAtItem(itemNumber), 'button')}>
      {t('thread.board.chip', { n: itemNumber })}
    </span>
  )
}

export function BoardShowLink({ itemNumber }: { itemNumber: number | undefined }) {
  const t = useT()
  return (
    <span className="bdt-show" data-tip={t('thread.board.showTip')} {...activateProps(() => showBoard(itemNumber), 'button')}>
      {t('thread.board.show')}
    </span>
  )
}
