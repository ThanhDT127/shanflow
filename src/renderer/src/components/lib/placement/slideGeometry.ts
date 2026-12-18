// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { docZoom, layoutRect } from '../../../fontScale'

export const HEADS = '.ladder-head, .item-head, .bt-head, .bt-list-head, .fv-top, .topbar, .dock-head, .review-diff > .bar'

export function stepColumn(btn: HTMLElement, list: { items: string; current: string }, dir: number): void {
  const items = [...(btn.closest(HEADS)?.parentElement?.querySelectorAll<HTMLElement>(list.items) ?? [])]
  if (!items.length) return
  const cur = items.findIndex((r) => r.matches(list.current))
  const next = items[cur < 0 ? 0 : (cur + dir + items.length) % items.length]!
  next.click()
  next.focus()
}

export function stepRows(root: HTMLElement, sel: string, dir: number): void {
  const rows = [...root.querySelectorAll<HTMLElement>(sel)]
  if (!rows.length) return
  const i = rows.indexOf(document.activeElement as HTMLElement)
  rows[i < 0 ? 0 : (i + dir + rows.length) % rows.length]?.focus()
}

export function slideBox(el: HTMLElement, btn: HTMLElement | null): { top: number; left: number; width: number; height: number } | null {
  const head = btn?.closest<HTMLElement>(HEADS)
  const area = head?.parentElement
  const base = el.offsetParent
  if (!head || !area || !(base instanceof HTMLElement)) return null
  const z = docZoom()
  const b = base.getBoundingClientRect()
  const h = head.getBoundingClientRect()
  const a = area.getBoundingClientRect()
  const r = btn!.getBoundingClientRect()
  const top = Math.max(b.top, Math.min(h.bottom, r.bottom + r.top - h.top))
  return {
    top: (top - b.top) / z - base.clientTop,
    left: (a.left - b.left) / z - base.clientLeft,
    width: a.width / z,
    height: (Math.min(a.bottom, b.bottom) - top) / z,
  }
}

export const roomFor = (btn: HTMLElement | null): number => {
  const area = btn?.closest(HEADS)?.parentElement
  return area ? layoutRect(area).width - 56 : Infinity
}
