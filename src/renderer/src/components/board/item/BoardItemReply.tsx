// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardItem } from '@shared/protocol'
import { useT } from '../../../i18n'
import { useBoard } from '../board-host'
import { boardReplyKey, useBoardItemDraft } from './board-item-draft'
import { BoardItemAsk } from './BoardItemAsk'

export function BoardItemReply({ item }: { item: BoardItem }) {
  const t = useT()
  const draftKey = boardReplyKey(item)
  const draft = useBoardItemDraft(draftKey)
  const to = item.status === 'blocked' ? item.blockedBy : draft?.seen.blockedBy
  const there = useBoard((s) => to?.kind === 'session' && s.sessions.some((x) => x.id === to.sessionId))
  if (!there || to?.kind !== 'session') return null
  return (
    <BoardItemAsk
      item={item}
      draftKey={draftKey}
      open={t('board-item.reply.open')}
      ask={t('board-item.reply.field', { name: to.name })}
      send={t('board-item.reply.send')}
      over={item.status === 'blocked' ? undefined : t('board-item.reply.notBlocked')}
      command={(text, seen) => ({ op: 'reply', itemNumber: item.number, text, to: seen.blockedBy!, reason: seen.blockedReason })}
    />
  )
}
