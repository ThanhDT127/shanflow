// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardCommand, BoardItem, BoardRefusalReason, BoardStage } from '@shared/protocol'
import { BOARD_USER } from '@shared/board/board-defaults'
import { previewBoardMove } from '@shared/board/board-preview'
import { boardStageIndex, boardStageName, boardStagesForItem, nextBoardStage } from '@shared/board/board-read'
import type { BoardShape } from './board-cards'

export type BoardDrop =
  | { kind: 'reorder' }
  | { kind: 'move'; back: boolean }
  | { kind: 'finish' }
  | { kind: 'approves'; stageName: string }
  | { kind: 'refused'; reason: BoardRefusalReason }

export function boardDropAt(board: Board, item: BoardItem, toStageId: string): BoardDrop {
  if (item.stageId === toStageId) return { kind: 'reorder' }
  const preview = previewBoardMove(board, BOARD_USER, item.number, toStageId)
  if (preview === 'ok') return { kind: 'move', back: boardStageIndex(board, toStageId) < boardStageIndex(board, item.stageId) }
  if (preview === 'needs_outputs') return { kind: 'finish' }
  if (preview === 'approves') return { kind: 'approves', stageName: boardStageName(board, item.stageId) }
  return { kind: 'refused', reason: preview.refused }
}

export function boardBeforeNumber(stageItems: readonly BoardItem[], dragged: number, index: number): number | undefined {
  return stageItems.filter((i) => i.number !== dragged)[index]?.number
}

export function boardPriorityCommand(stageItems: readonly BoardItem[], itemNumber: number, dir: 1 | -1): BoardCommand | null {
  const at = stageItems.findIndex((i) => i.number === itemNumber)
  if (dir === -1) return at > 0 ? { op: 'reorder', itemNumber, beforeNumber: stageItems[at - 1]!.number } : null
  return at < stageItems.length - 1 ? { op: 'reorder', itemNumber, beforeNumber: stageItems[at + 2]?.number } : null
}

export function boardStageStep(board: Board, item: BoardItem, dir: 1 | -1): BoardStage | undefined {
  if (dir === 1) return nextBoardStage(board, item)
  const used = boardStagesForItem(board, item)
  const at = used.findIndex((s) => s.id === item.stageId)
  return at > 0 ? used[at - 1] : undefined
}

export type BoardFocusDir = 'up' | 'down' | 'left' | 'right'

export type BoardCardKey =
  | { kind: 'focus'; dir: BoardFocusDir }
  | { kind: 'priority'; dir: 1 | -1 }
  | { kind: 'stage'; dir: 1 | -1 }
  | { kind: 'open' }

const ARROWS: Readonly<Record<string, BoardFocusDir>> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right'
}

export function boardCardKey(key: string, alt: boolean): BoardCardKey | null {
  if (key === 'Enter') return alt ? null : { kind: 'open' }
  const dir = ARROWS[key]
  if (!dir) return null
  if (!alt) return { kind: 'focus', dir }
  if (dir === 'up' || dir === 'down') return { kind: 'priority', dir: dir === 'up' ? -1 : 1 }
  return { kind: 'stage', dir: dir === 'left' ? -1 : 1 }
}

const backward = (dir: BoardFocusDir): boolean => dir === 'up' || dir === 'left'

function listTarget(groups: readonly (readonly number[])[], current: number, dir: BoardFocusDir): number | null {
  const flat = groups.flat()
  const at = flat.indexOf(current)
  return flat[at + (backward(dir) ? -1 : 1)] ?? null
}

function columnTarget(groups: readonly (readonly number[])[], current: number, dir: BoardFocusDir): number | null {
  const col = groups.findIndex((g) => g.includes(current))
  const row = groups[col]!.indexOf(current)
  const step = backward(dir) ? -1 : 1
  if (dir === 'up' || dir === 'down') return groups[col]![row + step] ?? null
  for (let c = col + step; c >= 0 && c < groups.length; c += step) {
    const g = groups[c]!
    if (g.length) return g[Math.min(row, g.length - 1)]!
  }
  return null
}

export function boardFocusTarget(
  groups: readonly (readonly number[])[],
  current: number,
  dir: BoardFocusDir,
  shape: BoardShape
): number | null {
  return shape === 'list' ? listTarget(groups, current, dir) : columnTarget(groups, current, dir)
}
