// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardItem } from '@shared/protocol'
import { useT } from '../../../i18n'
import { Button } from '../../controls'
import { useBoard } from '../board-host'
import { boardNowKey, type BoardNow } from './board-item-facts'

export function BoardItemHold({ item, was }: { item: BoardItem; was: BoardNow['is'] }) {
  const t = useT()
  const actOnBoard = useBoard((s) => s.actOnBoard)
  return (
    <div className="bdi-acts">
      <Button
        variant="default"
        tip={t('board-item.hold.back', { status: t(boardNowKey(was)) })}
        onClick={() => void actOnBoard({ op: 'take_off_hold', itemNumber: item.number })}
      >
        {t('board.cardMenu.offHold')}
      </Button>
    </div>
  )
}
