// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { railAway, useStore } from '../../store'
import { useEscape } from '../lib/overlay/escape'
import { docZoom, layoutRect } from '../../fontScale'
import { useT } from '../../i18n'

const SEEN = 'railGuideSeen'
const SETTLE_MS = 600

const due = (): boolean =>
  localStorage.getItem(SEEN) === null && localStorage.getItem('railFolded') === null && localStorage.getItem('railAuto') === null

export function useRailGuide(): { up: boolean; close: () => void } {
  const session = useStore((s) => s.view === 'session')
  const away = useStore(railAway)
  const [up, setUp] = useState(false)
  useEffect(() => {
    if (!session || !away) return setUp(false)
    if (!due()) return
    const t = setTimeout(() => setUp(due()), SETTLE_MS)
    return () => clearTimeout(t)
  }, [session, away])
  const close = (): void => {
    localStorage.setItem(SEEN, '1')
    setUp(false)
  }
  return { up, close }
}

const GAP = 10

export function RailGuide({ railRef, onClose }: { railRef: React.RefObject<HTMLElement | null>; onClose: () => void }) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState<{ right: number; bottom: number; caret: number } | null>(null)
  useEscape(true, onClose)
  useEffect(() => {
    const down = (e: MouseEvent): void => {
      if (!ref.current!.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', down, true)
    return () => document.removeEventListener('mousedown', down, true)
  }, [onClose])

  useLayoutEffect(() => {
    const place = (): void => {
      const z = docZoom()
      const rail = layoutRect(railRef.current!)
      const btn = layoutRect(railRef.current!.querySelector('.prail-opts')!)
      setAt({ right: rail.width + GAP, bottom: window.innerHeight / z - btn.bottom, caret: btn.height / 2 })
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [railRef])

  useEffect(() => {
    if (!at) return
    const f = requestAnimationFrame(() => ref.current!.classList.add('in'))
    return () => cancelAnimationFrame(f)
  }, [at])

  return createPortal(
    <div
      ref={ref}
      className="rail-guide"
      role="dialog"
      aria-labelledby="rail-guide-title"
      style={at ? { right: at.right, bottom: at.bottom, ['--caret' as string]: `${at.caret}px` } : { visibility: 'hidden' }}
    >
      <div className="rg-title" id="rail-guide-title">
        {t('files.rail.guide.title')}
      </div>
      <p className="rg-body">{t('files.rail.guide.body')}</p>
      <button className="rg-ok" onClick={onClose}>
        {t('files.rail.guide.ok')}
      </button>
    </div>,
    document.body
  )
}
