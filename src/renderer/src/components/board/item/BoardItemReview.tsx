// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardItem } from '@shared/protocol'
import { useBoard } from '../board-host'
import { useT } from '../../../i18n'
import { Button } from '../../controls'
import { boardSendBackKey } from './board-item-draft'
import { BoardItemAsk } from './BoardItemAsk'

export function BoardItemReview({ item, tell }: { item: BoardItem; tell: string | undefined }) {
  const t = useT()
  const actOnBoard = useBoard((s) => s.actOnBoard)
  const itemNumber = item.number
  return (
    <BoardItemAsk
      item={item}
      draftKey={boardSendBackKey(item)}
      open={t('board-item.review.sendBackOpen')}
      ask={tell ? t('board-item.review.fieldFor', { name: tell }) : t('board-item.review.field')}
      send={t('board-item.review.sendBack')}
      tip={tell ? t('board-item.review.sendBackTell', { name: tell }) : t('board-item.review.sendBack')}
      command={(comment) => ({ op: 'send_back', itemNumber, comment })}
    >
      <Button
        variant="primary"
        tip={tell ? t('board-item.review.approveTell', { name: tell }) : t('board-item.review.approve')}
        onClick={() => void actOnBoard({ op: 'approve', itemNumber })}
      >
        {t('board-item.review.approve')}
      </Button>
    </BoardItemAsk>
  )
}
