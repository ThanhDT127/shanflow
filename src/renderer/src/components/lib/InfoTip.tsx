// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { docZoom } from '../../fontScale'
import { useT } from '../../i18n'
import { useEscape } from './overlay/escape'

const OPEN_MS = 500

type Opened = false | 'hover' | 'held'

export function InfoTip({ title, text, small, end }: { title: string; text: string; small?: boolean; end?: boolean }) {
  const t = useT()
  const id = useId()
  const glyph = useRef<HTMLButtonElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [open, setOpen] = useState<Opened>(false)
  const close = (): void => {
    clearTimeout(timer.current)
    setOpen(false)
  }
  useEscape(!!open, close)
  useLayoutEffect(() => {
    const el = tip.current
    if (!open || !el) return
    const z = docZoom()
    const r = glyph.current!.getBoundingClientRect()
    const x = end ? r.right / z + 10 - el.offsetWidth : r.left / z - 10
    el.style.left = `${Math.min(Math.max(8, x), window.innerWidth / z - el.offsetWidth - 8)}px`
    el.style.top = `${r.bottom / z + 8}px`
  }, [open, end])
  return (
    <>
      <button
        ref={glyph}
        type="button"
        className={`info-tip${small ? ' sm' : ''}${open ? ' open' : ''}`}
        aria-label={t('common.aboutTitle', { title })}
        aria-expanded={!!open}
        aria-describedby={open ? id : undefined}
        onPointerEnter={() => {
          clearTimeout(timer.current)
          timer.current = setTimeout(() => setOpen((o) => o || 'hover'), OPEN_MS)
        }}
        onPointerLeave={close}
        onClick={() => {
          clearTimeout(timer.current)
          setOpen((o) => (o === 'held' ? false : 'held'))
        }}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && setOpen('held')}
        onBlur={close}
      >
        i
      </button>
      {open &&
        createPortal(
          <div ref={tip} id={id} role="tooltip" className="tip bare info-tip-ex">
            {text}
          </div>,
          document.body
        )}
    </>
  )
}
