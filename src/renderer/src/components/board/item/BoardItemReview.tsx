// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardItem } from '@shared/protocol'
import { useBoard } from '../board-host'
import { useT } from '../../../i18n'
import { Button } from '../../controls'
import { boardSendBackKey, useBoardItemDraft } from './board-item-draft'
import { BoardItemAsk } from './BoardItemAsk'

export function BoardItemReview({ item, tell }: { item: BoardItem; tell: string | undefined }) {
  const t = useT()
  const actOnBoard = useBoard((s) => s.actOnBoard)
  const itemNumber = item.number
  const draftKey = boardSendBackKey(item)
  const draft = useBoardItemDraft(draftKey)
  if (item.hold && !draft) return null
  return (
    <BoardItemAsk
      item={item}
      draftKey={draftKey}
      open={t('board-item.review.sendBackOpen')}
      ask={tell ? t('board-item.review.fieldFor', { name: tell }) : t('board-item.review.field')}
      send={t('board-item.review.sendBack')}
      tip={tell ? t('board-item.review.sendBackTell', { name: tell }) : t('board-item.review.sendBack')}
      over={item.hold && t('board-item.hold.cantSend')}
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
