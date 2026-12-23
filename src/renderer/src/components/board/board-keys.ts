// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardItem } from '@shared/protocol'
import { boardItemByNumber, boardItemsByStage } from '@shared/board/board-read'
import { isComposing } from '../lib/keyboard'
import type { MenuPos } from '../sidebar/RailMenu'
import { isMenuKey } from '../sidebar/row-keys'
import { assertNever } from '../lib/assertNever'
import { formAt, moveBoardCard } from './board-act'
import type { BoardShape, BoardStageGroup } from './board-cards'
import type { BoardSurface } from './board-host'
import { boardCardKey, boardFocusTarget, boardPriorityCommand, boardStageStep, type BoardCardKey, type BoardFocusDir } from './board-moves'

function focusCard(root: HTMLElement, itemNumber: number | null): void {
  if (itemNumber !== null) root.querySelector<HTMLElement>(`.bd-card[data-n="${itemNumber}"]`)?.focus()
}

export interface BoardKeyScope {
  readonly surface: BoardSurface
  readonly board: Board
  readonly rows: readonly BoardStageGroup[][]
  readonly finished: readonly BoardItem[]
  readonly shape: BoardShape
}

const cardOf = (e: React.KeyboardEvent): HTMLElement | null => (e.target as HTMLElement).closest<HTMLElement>('.bd-card[data-n]')

export function onBoardAreaKey(e: React.KeyboardEvent<HTMLElement>, s: BoardSurface, done: boolean, openMenu: (itemNumber: number, pos: MenuPos) => void): void {
  const card = cardOf(e)
  if (e.defaultPrevented || isComposing(e.nativeEvent) || !card) return
  const itemNumber = Number(card.dataset['n'])
  if (isMenuKey(e)) {
    e.preventDefault()
    const r = card.getBoundingClientRect()
    return openMenu(itemNumber, { x: r.left + 16, y: r.bottom - 4, fromKeyboard: true })
  }
  const key = done && !e.altKey && boardCardKey(e.key, false)
  if (!key || (key.kind === 'focus' && (key.dir === 'left' || key.dir === 'right'))) return
  e.preventDefault()
  if (key.kind === 'open') return s.openBoardItem(itemNumber)
  const cards = [...e.currentTarget.querySelectorAll<HTMLElement>('.bd-card[data-n]')]
  cards[cards.indexOf(card) + (key.kind === 'focus' && key.dir === 'up' ? -1 : 1)]?.focus()
}

function cardKeyFor(e: React.KeyboardEvent, item: BoardItem): BoardCardKey | null {
  const key = boardCardKey(e.key, e.altKey)
  const moves = key?.kind === 'priority' || key?.kind === 'stage'
  return item.closed && moves ? null : key
}

const numbersOf = (items: readonly BoardItem[]): number[] => items.map((i) => i.number)

const rowOf = (rows: readonly BoardStageGroup[][], item: BoardItem): BoardStageGroup[] =>
  rows.find((r) => r.some((g) => g.items.includes(item))) ?? rows[0]!

function focusColumns({ rows, finished }: BoardKeyScope, item: BoardItem, dir: BoardFocusDir): number[][] {
  const across = dir === 'left' || dir === 'right'
  const stages = across ? rowOf(rows, item).map((g) => g.items) : rows[0]!.map((_, at) => rows.flatMap((r) => r[at]!.items))
  return [...stages, finished].map(numbersOf)
}

export function onBoardCardKey(e: React.KeyboardEvent<HTMLElement>, scope: BoardKeyScope): void {
  const { surface: s, board, rows, shape } = scope
  if (e.defaultPrevented || isComposing(e.nativeEvent) || e.metaKey || e.ctrlKey) return
  const card = cardOf(e)
  if (!card) return
  const itemNumber = Number(card.dataset['n'])
  const item = boardItemByNumber(board, itemNumber)!
  const key = cardKeyFor(e, item)
  if (!key) return
  e.preventDefault()
  switch (key.kind) {
    case 'open':
      return s.openBoardItem(itemNumber)
    case 'focus':
      return focusCard(e.currentTarget, boardFocusTarget(focusColumns(scope, item, key.dir), itemNumber, key.dir, shape))
    case 'priority': {
      const shown = rowOf(rows, item).find((g) => g.stage.id === item.stageId)!.items
      const command = boardPriorityCommand(shown, itemNumber, key.dir, boardItemsByStage(board)[item.stageId])
      if (command) void s.actOnBoard(command)
      return
    }
    case 'stage': {
      const to = boardStageStep(board, item, key.dir)
      if (to) moveBoardCard(s, board, item, { stageId: to.id, at: formAt(card, true) })
      return
    }
    default:
      return assertNever(key)
  }
}
