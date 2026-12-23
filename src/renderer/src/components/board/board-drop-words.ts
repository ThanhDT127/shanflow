// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useT } from '../../i18n'
import type { BoardRefusalReason } from '@shared/protocol'
import type { MessageKey } from '@shared/i18n'
import { assertNever } from '../lib/assertNever'
import type { BoardDrop, BoardRowDrop } from './board-moves'

const REFUSED: Partial<Record<BoardRefusalReason, MessageKey>> = { one_stage_at_a_time: 'board.drop.oneStage', on_hold: 'board.drop.onHold' }

export function useDropWords(): (drop: BoardDrop, from: string, to: string) => string {
  const t = useT()
  return (drop, from, to) => {
    switch (drop.kind) {
      case 'reorder':
        return ''
      case 'move':
        return drop.back ? t('board.drop.reopens', { stage: to }) : t('board.drop.finish', { stage: from })
      case 'finish':
        return t('board.drop.finish', { stage: from })
      case 'approves':
        return t('board.drop.approves', { stage: drop.stageName })
      case 'refused':
        return t(REFUSED[drop.reason] ?? 'board.drop.refused')
      default:
        return assertNever(drop)
    }
  }
}

export function useRowDropWords(): (drop: BoardRowDrop, from: string, to: string) => string {
  const t = useT()
  const stageWords = useDropWords()
  return ({ stage, approves, topic }, from, to) => {
    if (stage.kind === 'refused') return stageWords(stage, from, to)
    const moved = topic && ('to' in topic ? t('board.drop.moveTo', { name: topic.to }) : t('board.drop.takeOut', { name: topic.from }))
    const staged = approves
      ? t('board.drop.approve', { stage: from })
      : stage.kind === 'move' && stage.back
        ? t('board.drop.backTo', { stage: to })
        : stageWords(stage, from, to)
    return [moved, staged].filter(Boolean).join(' · ')
  }
}
