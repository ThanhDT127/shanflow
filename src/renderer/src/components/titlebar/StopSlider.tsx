// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'

export interface SliderStop {
  value: number
  at: number
}

export function StopSlider({
  window,
  pct,
  at,
  stops,
  idx,
  enabled,
  label,
  valueText,
  onPick
}: {
  window: number
  pct: number
  at: number
  stops: readonly SliderStop[]
  idx: number
  enabled: boolean
  label: string
  valueText: string
  onPick: (i: number) => void
}): React.JSX.Element {
  const barRef = useRef<HTMLSpanElement>(null)
  const dragging = useRef(false)
  const [drag, setDrag] = useState(false)
  const last = stops.length - 1

  const pick = (i: number): void => onPick(Math.max(0, Math.min(last, i)))
  const fromX = (clientX: number): void => {
    const r = barRef.current!.getBoundingClientRect()
    if (r.width <= 0) return
    const t = ((clientX - r.left) / r.width) * window
    pick(stops.reduce((b, s, i) => (Math.abs(s.at - t) < Math.abs(stops[b]!.at - t) ? i : b), 0))
  }
  const endDrag = (): void => {
    dragging.current = false
    setDrag(false)
  }
  const KEY_STEP: Record<string, number> = {
    ArrowLeft: idx - 1,
    ArrowDown: idx - 1,
    ArrowRight: idx + 1,
    ArrowUp: idx + 1,
    Home: 0,
    End: last
  }

  return (
    <span
      ref={barRef}
      className={`ctxp-bar${enabled ? '' : ' fixed'}${drag ? ' drag' : ''}`}
      style={{ '--at': `${(100 * at) / window}%` } as React.CSSProperties}
      role="slider"
      tabIndex={enabled ? 0 : -1}
      aria-disabled={!enabled}
      aria-label={label}
      aria-valuemin={stops[0]!.value}
      aria-valuemax={stops[last]!.value}
      aria-valuenow={stops[idx]!.value}
      aria-valuetext={valueText}
      onPointerDown={(e) => {
        if (!enabled) return
        dragging.current = true
        setDrag(true)
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
        }
        fromX(e.clientX)
      }}
      onPointerMove={(e) => {
        if (dragging.current) fromX(e.clientX)
      }}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={(e) => {
        const to = KEY_STEP[e.key]
        if (!enabled || to === undefined) return
        e.preventDefault()
        pick(to)
      }}
    >
      <i style={{ width: `${pct}%` }} />
      {enabled && stops.map((s) => <span key={s.value} className="ctxp-stop" style={{ left: `${(100 * s.at) / window}%` }} />)}
      <b className="ctxp-mark" />
    </span>
  )
}
