// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
const MAX_HITS = 10_000

export function foldCase(s: string): string {
  const low = s.toLowerCase()
  if (low.length === s.length) return low
  return Array.from(s, (c) => (c.toLowerCase().length === c.length ? c.toLowerCase() : c)).join('')
}

export const canHighlight = (): boolean => typeof Highlight !== 'undefined' && 'highlights' in CSS

export function findRanges(root: HTMLElement, query: string, skip?: string): Range[] {
  const q = foldCase(query)
  const out: Range[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (skip && n.parentElement?.closest(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
  })
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const hay = node.textContent && foldCase(node.textContent)
    if (!hay) continue
    for (let idx = hay.indexOf(q); idx !== -1; idx = hay.indexOf(q, idx + q.length)) {
      if (out.length === MAX_HITS) return out
      const r = document.createRange()
      r.setStart(node, idx)
      r.setEnd(node, idx + q.length)
      out.push(r)
    }
  }
  return out
}

export function paintRanges(all: string, cur: string, ranges: Range[], at: number): void {
  if (!canHighlight()) return
  const active = ranges[at]
  if (!active) {
    CSS.highlights.delete(all)
    CSS.highlights.delete(cur)
    return
  }
  const every = new Highlight()
  for (const r of ranges) every.add(r)
  CSS.highlights.set(all, every)
  CSS.highlights.set(cur, new Highlight(active))
}
