// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardItem } from '@shared/protocol'
import { boardItemWaitsForUser } from '@shared/board/board-read'

export type BoardMark = 'todo' | 'progress' | 'blocked' | 'hold' | 'review' | 'sreview' | 'done' | 'cancelled' | 'skip'

export interface BoardMarkPaint {
  stroke?: string
  fill?: string
  strokeWidth?: string
  strokeLinecap?: 'round'
  strokeLinejoin?: 'round'
  strokeDasharray?: string
}

export type BoardMarkPart =
  | { tag: 'circle'; geo: { cx: string; cy: string; r: string }; paint: BoardMarkPaint }
  | { tag: 'path'; geo: { d: string }; paint: BoardMarkPaint }

const ink = (token: string): string => `var(--${token})`
const ring = (r: string, paint: BoardMarkPaint): BoardMarkPart => ({ tag: 'circle', geo: { cx: '7', cy: '7', r }, paint })
const line = (d: string, paint: BoardMarkPaint): BoardMarkPart => ({ tag: 'path', geo: { d }, paint })
const stroked = (token: string, width = '1.5'): BoardMarkPaint => ({ stroke: ink(token), strokeWidth: width })
const rounded = (token: string, width: string): BoardMarkPaint => ({
  ...stroked(token, width),
  strokeLinecap: 'round',
  strokeLinejoin: 'round'
})

export function boardMarkParts(mark: BoardMark, live = false): BoardMarkPart[] {
  switch (mark) {
    case 'todo':
      return [ring('5.6', stroked('text-3'))]
    case 'progress': {
      const tone = live ? 'accent' : 'text-2'
      return [ring('5.6', stroked(tone)), line('M7 4.2V7.2l2 1.3', rounded(tone, '1.5'))]
    }
    case 'blocked':
      return [ring('6.2', { fill: ink('danger') }), line('M4.4 7h5.2', rounded('card', '1.7'))]
    case 'hold':
      return [ring('6.2', { fill: ink('text-2') }), line('M5.3 4.7v4.6M8.7 4.7v4.6', rounded('card', '1.7'))]
    case 'review':
      return [ring('5.4', stroked('need', '2'))]
    case 'sreview':
      return [ring('5.6', stroked('text-2')), ring('2', { fill: ink('text-2') })]
    case 'done':
      return [ring('6.2', { fill: ink('text-3') }), line('M4.3 7.2l1.9 1.9 3.6-3.8', rounded('card', '1.6'))]
    case 'cancelled':
      return [ring('5.6', stroked('text-3')), line('M3.2 10.8l7.6-7.6', stroked('text-3'))]
    case 'skip':
      return [ring('5.6', { ...stroked('text-3'), strokeDasharray: '2.1 2.3' })]
  }
}

export function boardItemMark(board: Board, item: BoardItem): BoardMark {
  if (item.closed) return item.closed.kind === 'done' ? 'done' : 'cancelled'
  if (item.hold) return 'hold'
  switch (item.status) {
    case 'todo':
      return 'todo'
    case 'in_progress':
      return 'progress'
    case 'blocked':
      return 'blocked'
    case 'in_review':
      return boardItemWaitsForUser(board, item) ? 'review' : 'sreview'
  }
}

const SVG_NS = 'http://www.w3.org/2000/svg'

export function buildBoardMarkSvg(mark: BoardMark, live = false): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('class', 'bd-mark')
  svg.setAttribute('viewBox', '0 0 14 14')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('aria-hidden', 'true')
  for (const part of boardMarkParts(mark, live)) {
    const el = document.createElementNS(SVG_NS, part.tag)
    for (const [k, v] of Object.entries(part.geo)) el.setAttribute(k, v)
    Object.assign(el.style, part.paint)
    svg.appendChild(el)
  }
  return svg
}
