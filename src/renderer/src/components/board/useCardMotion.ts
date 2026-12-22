// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect, useRef, type RefObject } from 'react'
import { prefersReducedMotion } from '../lib/reducedMotion'

const GLIDE_MS = 200

interface Seen {
  x: number
  y: number
  at: string
}

function flash(el: HTMLElement): void {
  el.classList.remove('flash')
  void el.offsetWidth
  el.classList.add('flash')
}

function glide(el: HTMLElement, from: Seen, to: Seen): void {
  const dx = from.x - to.x
  const dy = from.y - to.y
  if (dx || dy)
    el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: GLIDE_MS, easing: 'cubic-bezier(.2,0,0,1)' })
  setTimeout(() => flash(el), dx || dy ? GLIDE_MS : 0)
}

export function useCardMotion(rootRef: RefObject<HTMLElement | null>, items: unknown): void {
  const seen = useRef(new Map<string, Seen>())
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || !items) return
    const box = root.getBoundingClientRect()
    const moves = seen.current.size > 0 && !prefersReducedMotion()
    const latest = Math.max(0, ...[...seen.current.values()].map((v) => Number(v.at)))
    const next = new Map<string, Seen>()
    for (const el of root.querySelectorAll<HTMLElement>('.bd-card[data-n]')) {
      const r = el.getBoundingClientRect()
      const now: Seen = { x: r.left - box.left + root.scrollLeft, y: r.top - box.top + root.scrollTop, at: el.dataset['at'] ?? '' }
      const was = seen.current.get(el.dataset['n']!)
      const changed = was ? was.at !== now.at : Number(now.at) > latest
      if (moves && changed) glide(el, was ?? now, now)
      next.set(el.dataset['n']!, now)
    }
    seen.current = next
  }, [rootRef, items])
}
