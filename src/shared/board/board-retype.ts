// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardItem, BoardStageRecord, BoardType, BoardTypeSkip } from '@shared/protocol'
import { boardStageHasWork, boardStageIndex, boardStageRecord, boardTypeOf, nextBoardStage } from './board-read'
import { BOARD_UNBLOCKED, patchStageRecord, type BoardStep } from './board-step'

type StagePatch = Pick<BoardStageRecord, 'skipped'>

interface StageUse {
  readonly used: boolean
  readonly wasUsed: boolean
  readonly work: boolean
  readonly skippedBy: BoardTypeSkip['change'] | 'someone' | undefined
}

export const boardTypeArticle = (typeName: string): string => (/^[aeiou]/i.test(typeName) ? 'an' : 'a')

const skipWords = ({ change, type }: BoardTypeSkip): string =>
  change === 'to' ? `changed to ${type}` : `it was ${boardTypeArticle(type)} ${type}`

function skipAhead({ used, work, skippedBy }: StageUse): BoardTypeSkip['change'] | 'clear' | 'keep' {
  if (used) return skippedBy === undefined || skippedBy === 'someone' ? 'keep' : 'clear'
  return work && !skippedBy ? 'to' : 'keep'
}

const skipBehind = ({ used, wasUsed, work, skippedBy }: StageUse): 'from' | 'keep' =>
  used && !wasUsed && !work && !skippedBy ? 'from' : 'keep'

export function retypedBoardItem(step: BoardStep, item: BoardItem, type: BoardType): BoardItem {
  const { board, actor } = step
  const from = boardTypeOf(board, item)
  const current = boardStageIndex(board, item.stageId)
  const skippedByType = (change: BoardTypeSkip['change']): StagePatch => {
    const byType = { change, type: change === 'to' ? type.name : from?.name ?? item.typeId }
    return { skipped: { reason: skipWords(byType), by: actor, byType } }
  }
  const useOf = (stageId: string): StageUse => {
    const { skipped } = boardStageRecord(item, stageId)
    return {
      used: type.stageIds.includes(stageId),
      wasUsed: from?.stageIds.includes(stageId) ?? true,
      work: boardStageHasWork(item, stageId),
      skippedBy: skipped && (skipped.byType?.change ?? 'someone')
    }
  }
  const retyped = board.stages.reduce<BoardItem>(
    (next, { id }, index) => {
      if (index === current) return next
      const use = useOf(id)
      const stale = !use.used && !use.work && use.skippedBy === 'from'
      const skip = stale ? 'clear' : index < current ? skipBehind(use) : skipAhead(use)
      if (skip === 'keep') return next
      return patchStageRecord(next, id, skip === 'clear' ? { skipped: undefined } : skippedByType(skip))
    },
    { ...item, typeId: type.id }
  )
  const next = type.stageIds.includes(item.stageId) ? undefined : nextBoardStage(board, retyped)
  if (!next) return retyped
  const left = patchStageRecord(retyped, item.stageId, skippedByType('to'))
  return { ...left, stageId: next.id, status: 'todo', holder: undefined, ...BOARD_UNBLOCKED }
}
