// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardActor, BoardStageRecord } from '@shared/protocol'
import { useT } from '../../../i18n'
import { relTime } from '../../lib/rel-time'
import { BoardProse } from '../BoardProse'
import { boardStageQuotes } from './board-item-stages'

export function useActorName(): (actor: BoardActor) => string {
  const t = useT()
  return (actor) => (actor.kind === 'user' ? t('board.you') : actor.name)
}

export function BoardItemQuotes({ record, now }: { record: BoardStageRecord; now: number }) {
  const t = useT()
  const nameOf = useActorName()
  return boardStageQuotes(record).map(({ did, by, at, words }) => (
    <blockquote key={at} className="bdi-quote">
      <BoardProse text={words} />
      <div className="bdi-by">{t(`board-item.note.${did}`, { name: nameOf(by), time: relTime(at, now) })}</div>
    </blockquote>
  ))
}
