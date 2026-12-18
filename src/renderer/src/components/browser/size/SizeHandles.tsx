// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { BrowserPage, BrowserViewport } from '@shared/protocol'
import { useStore } from '../state/bound'
import { fitBox, type Size } from '../hostLayout'
import { docZoom } from '../../../fontScale'
import { clampSide, frameSize } from './sizing'

type Edge = 'r' | 'b' | 'c'

export function SizeHandles({ page, slot }: { page: BrowserPage; slot: Size | null }): React.JSX.Element | null {
  const v = page.viewport
  if (!v || !slot) return null
  const { box, scale } = fitBox({ x: 0, y: 0, ...slot }, v, page.zoom)
  const at = { x: box.x, y: box.y, w: box.width * scale, h: box.height * scale }
  const handles = !v.preset && page.control !== 'agent'
  return (
    <>
      <div className="sz-frame" style={{ left: at.x, top: at.y, width: at.w, height: at.h }} />
      {handles && (
        <>
          <Handle edge="r" page={page} v={v} slot={slot} px={scale * page.zoom} style={{ left: at.x + at.w, top: at.y, height: at.h }} />
          <Handle edge="b" page={page} v={v} slot={slot} px={scale * page.zoom} style={{ left: at.x, top: at.y + at.h, width: at.w }} />
          <Handle edge="c" page={page} v={v} slot={slot} px={scale * page.zoom} style={{ left: at.x + at.w, top: at.y + at.h }} />
        </>
      )}
    </>
  )
}

function Handle(props: { edge: Edge; page: BrowserPage; v: BrowserViewport; slot: Size; px: number; style: React.CSSProperties }): React.JSX.Element {
  const { edge, page, v, slot, px, style } = props
  const setViewport = useStore((s) => s.setBrowserViewport)
  const [dragging, setDragging] = useState(false)
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>): void => {
    e.preventDefault()
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    document.body.classList.add('panel-dragging')
    setDragging(true)
    const from = frameSize(page, v, slot)
    const x0 = e.clientX
    const y0 = e.clientY
    const z = docZoom()
    let sent = `${from.width}x${from.height}`
    const move = (ev: PointerEvent): void => {
      const width = edge === 'b' ? from.width : clampSide(from.width + (2 * (ev.clientX - x0)) / z / px)
      const height = edge === 'r' ? from.height : clampSide(from.height + (ev.clientY - y0) / z / px)
      if (`${width}x${height}` === sent) return
      sent = `${width}x${height}`
      setViewport(page.id, { width, height })
    }
    const up = (): void => {
      el.removeEventListener('pointermove', move)
      document.body.classList.remove('panel-dragging')
      setDragging(false)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up, { once: true })
    el.addEventListener('pointercancel', up, { once: true })
  }
  return <div className={`sz-h ${edge}${dragging ? ' drag' : ''}`} style={style} onPointerDown={onPointerDown} aria-hidden="true" />
}
