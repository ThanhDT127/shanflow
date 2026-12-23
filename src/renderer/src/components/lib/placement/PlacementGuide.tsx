// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../../../store'
import { shownPanel } from '../../../store/dock-visibility'
import { useEscape } from '../overlay/escape'
import { docZoom, layoutRect } from '../../../fontScale'
import { useT } from '../../../i18n'

const SEEN = 'placementGuideSeen'
const SETTLE_MS = 600
const RAIL_TOOLS: readonly string[] = ['files', 'changes', 'terminal', 'browser', 'details', 'tasks']

const due = (): boolean => localStorage.getItem(SEEN) === null && localStorage.getItem('toolPlacements') === null

const markSeen = (): void => localStorage.setItem(SEEN, '1')

export function usePlacementGuide(railGuideUp: boolean): { up: boolean; close: () => void } {
  const panel = useStore((s) => {
    const p = shownPanel(s)
    return p && RAIL_TOOLS.includes(p.facet) ? `${p.facet}.${p.at}` : null
  })
  const [up, setUp] = useState(false)
  const was = useRef(panel)
  const close = useCallback((): void => {
    markSeen()
    setUp(false)
  }, [])
  const show = useEffectEvent((): void => setUp(due() && !railGuideUp && trigger() != null))
  const opened = useEffectEvent((before: string | null): boolean => {
    if (up) close()
    else if (before && panel && before.split('.')[0] === panel.split('.')[0]) markSeen()
    else return !!panel && due() && !railGuideUp
    return false
  })
  useEffect(() => {
    const before = was.current
    was.current = panel
    if (!opened(before)) return
    const t = setTimeout(show, SETTLE_MS)
    return () => clearTimeout(t)
  }, [panel])
  return { up, close }
}

function trigger(): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>('.vm.place-dd')
  return [...all].find((el) => !el.closest('.asides-panel, .ladder-popover, .ladder-dock.bottom')) ?? null
}

const GAP = 9
const INSET = 8

export function PlacementGuide({ onClose }: { onClose: () => void }): React.JSX.Element {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState<{ top: number; right: number; caret: number } | null>(null)
  useEscape(true, onClose)
  useEffect(() => {
    const down = (e: MouseEvent): void => {
      if (!ref.current!.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', down, true)
    return () => document.removeEventListener('mousedown', down, true)
  }, [onClose])

  useLayoutEffect(() => {
    const ctl = trigger()!
    ctl.classList.add('guided')
    ctl.addEventListener('pointerenter', onClose)
    const place = (): void => {
      const btn = layoutRect(ctl)
      const pane = ctl.closest('.ladder-float, .ladder-dock, .dock-right > .panel')
      const edge = pane ? layoutRect(pane).right : window.innerWidth / docZoom()
      const right = window.innerWidth / docZoom() - edge + INSET
      setAt({ top: btn.bottom + GAP, right, caret: edge - INSET - (btn.left + btn.width / 2) - 5 })
    }
    place()
    window.addEventListener('resize', place)
    return () => {
      ctl.classList.remove('guided')
      ctl.removeEventListener('pointerenter', onClose)
      window.removeEventListener('resize', place)
    }
  }, [onClose])

  useEffect(() => {
    if (!at) return
    const f = requestAnimationFrame(() => ref.current!.classList.add('in'))
    return () => cancelAnimationFrame(f)
  }, [at])

  return createPortal(
    <div
      ref={ref}
      className="rail-guide placement-guide"
      role="dialog"
      aria-labelledby="placement-guide-title"
      style={at ? ({ top: at.top, right: at.right, '--caret': `${at.caret}px` } as React.CSSProperties) : { visibility: 'hidden' }}
    >
      <div className="rg-title" id="placement-guide-title">
        {t('chrome.placement.guide.title')}
      </div>
      <p className="rg-body">{t('chrome.placement.guide.body')}</p>
      <button className="rg-ok" onClick={onClose}>
        {t('chrome.placement.guide.ok')}
      </button>
    </div>,
    document.body
  )
}
