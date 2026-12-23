// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardItem } from '@shared/protocol'
import { boardItemByNumber, boardStageName } from '@shared/board/board-read'
import { boardItemMark, buildBoardMarkSvg, type BoardMark } from '../board/marks/board-mark'
import { boardItemState, type BoardItemState } from './board-pick'
import type { BoardRefTag } from './board-ref-text'
import type { MessageKey } from '@shared/i18n'
import { getT } from '../../i18n'

export interface BoardRefLook extends BoardRefTag {
  mark?: BoardMark | undefined
  live?: boolean | undefined
  tip?: string | undefined
}

export type BoardRefResolver = (tag: BoardRefTag) => BoardRefLook | null

export const keepBoardRef: BoardRefResolver = (tag) => tag

export const BOARD_STATE_TIP: Record<BoardItemState, MessageKey> = {
  todo: 'board-picker.tip.todo',
  in_progress: 'board-picker.tip.in_progress',
  blocked: 'board-picker.tip.blocked',
  on_hold: 'board-picker.tip.on_hold',
  in_review: 'board-picker.tip.in_review',
  waiting: 'board-picker.tip.waiting'
}

export function boardRefLook(board: Board, item: BoardItem, live: boolean): BoardRefLook {
  return {
    number: item.number,
    title: item.title,
    mark: boardItemMark(board, item),
    live,
    tip: getT()(BOARD_STATE_TIP[boardItemState(board, item)], { stage: boardStageName(board, item.stageId) })
  }
}

export function boardResolver(board: Board | undefined, live: (item: BoardItem) => boolean): BoardRefResolver {
  if (!board) return keepBoardRef
  return (tag) => {
    const item = boardItemByNumber(board, tag.number)
    return item ? boardRefLook(board, item, live(item)) : null
  }
}

export function buildBoardRef(look: BoardRefLook): HTMLElement {
  const span = document.createElement('span')
  span.className = 'bref'
  span.contentEditable = 'false'
  span.dataset.number = String(look.number)
  span.dataset.itemTitle = look.title
  if (look.tip) span.dataset.tip = look.tip
  span.setAttribute('role', 'img')
  const label = getT()('board-picker.token', { number: String(look.number), title: look.title })
  span.setAttribute('aria-label', getT()('composer.token.removable', { label }))
  if (look.mark) span.appendChild(buildBoardMarkSvg(look.mark, look.live))
  for (const [cls, txt] of [
    ['num', `#${look.number}`],
    ['t', look.title]
  ] as const) {
    const s = document.createElement('span')
    s.className = cls
    s.textContent = txt
    span.appendChild(s)
  }
  return span
}

export const boardRefTagOf = (el: HTMLElement): BoardRefTag => ({
  number: Number(el.dataset.number),
  title: el.dataset.itemTitle ?? ''
})
