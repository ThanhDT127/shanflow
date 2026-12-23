// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { docZoom } from '../../../fontScale'
import type { InWindowPlacement } from '../../lib/placement/mode'
import { LIST_STOP } from '../../lib/placement/ListStop'

const PANEL: Partial<Record<InWindowPlacement, string>> = {
  dock: '.ladder-dock:not(.full, .bottom)',
  float: '.ladder-float',
  full: '.ladder-dock.full'
}

const boxOf = (el: Element): Element => el.closest('.dock-right > .panel') ?? el
const widthOf = (el: Element | null): number => (el ? boxOf(el).getBoundingClientRect().width / docZoom() : 0)

export function usePanelWide(placement: InWindowPlacement): boolean {
  const [wide, setWide] = useState(placement === 'full')
  const watch = useRef<{ el: Element | null; ro: ResizeObserver | null }>({ el: null, ro: null })

  useLayoutEffect(() => {
    const sel = PANEL[placement]
    const el = sel ? document.querySelector(`${sel}:is(.term-detail, .term-list-box)`) : null
    if (el && el === watch.current.el) return
    watch.current.ro?.disconnect()
    const w = widthOf(el)
    setWide(w ? w >= LIST_STOP : placement === 'full')
    if (!el) return void (watch.current = { el, ro: null })
    const ro = new ResizeObserver(() => widthOf(el) && setWide(widthOf(el) >= LIST_STOP))
    ro.observe(boxOf(el))
    watch.current = { el, ro }
  })
  useEffect(
    () => () => {
      watch.current.ro?.disconnect()
      watch.current = { el: null, ro: null }
    },
    []
  )
  return wide
}
