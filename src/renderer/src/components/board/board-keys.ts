// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board } from '@shared/protocol'
import { boardItemByNumber } from '@shared/board/board-read'
import { isComposing } from '../lib/keyboard'
import type { MenuPos } from '../sidebar/RailMenu'
import { isMenuKey } from '../sidebar/row-keys'
import { assertNever } from '../lib/assertNever'
import { formAt, moveBoardCard } from './board-act'
import type { BoardShape, BoardStageGroup } from './board-cards'
import type { BoardSurface } from './board-host'
import { boardCardKey, boardFocusTarget, boardPriorityCommand, boardStageStep } from './board-moves'

function focusCard(root: HTMLElement, itemNumber: number | null): void {
  if (itemNumber !== null) root.querySelector<HTMLElement>(`.bd-card[data-n="${itemNumber}"]`)?.focus()
}

export interface BoardKeyScope {
  readonly surface: BoardSurface
  readonly board: Board
  readonly groups: BoardStageGroup[]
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

export function onBoardCardKey(e: React.KeyboardEvent<HTMLElement>, { surface: s, board, groups, shape }: BoardKeyScope): void {
  if (e.defaultPrevented || isComposing(e.nativeEvent) || e.metaKey || e.ctrlKey) return
  const card = cardOf(e)
  const key = card && boardCardKey(e.key, e.altKey)
  if (!card || !key) return
  e.preventDefault()
  const itemNumber = Number(card.dataset['n'])
  const item = boardItemByNumber(board, itemNumber)!
  switch (key.kind) {
    case 'open':
      return s.openBoardItem(itemNumber)
    case 'focus':
      return focusCard(e.currentTarget, boardFocusTarget(groups.map((g) => g.items.map((i) => i.number)), itemNumber, key.dir, shape))
    case 'priority': {
      const stageItems = groups.find((g) => g.stage.id === item.stageId)?.items ?? []
      const command = boardPriorityCommand(stageItems, itemNumber, key.dir)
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
