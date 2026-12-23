// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export const RENDER_THROTTLE_MS = 80
const THROTTLE_MAX_MS = 240
const THROTTLE_DUTY = 4

export function useThrottledText(text: string, active: boolean): string {
  const [shown, setShown] = useState(text)
  const latest = useRef(text)
  latest.current = text
  const cooling = useRef(false)
  const pending = useRef(false)
  const mounted = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const gap = useRef(RENDER_THROTTLE_MS)
  const handedAt = useRef(0)
  const handed = useRef(text)

  const show = (next: string): void => {
    if (next !== handed.current) handedAt.current = performance.now()
    handed.current = next
    setShown(next)
  }

  useLayoutEffect(() => {
    if (!handedAt.current) return
    const cost = performance.now() - handedAt.current
    handedAt.current = 0
    gap.current = Math.min(THROTTLE_MAX_MS, Math.max(RENDER_THROTTLE_MS, cost * THROTTLE_DUTY))
  }, [shown])

  useEffect(() => {
    if (!active) {
      if (timer.current) clearTimeout(timer.current)
      timer.current = undefined
      cooling.current = false
      pending.current = false
      show(latest.current)
      return
    }
    if (!mounted.current) {
      mounted.current = true
      show(latest.current)
      return
    }
    if (cooling.current) {
      pending.current = true
      return
    }
    cooling.current = true
    show(latest.current)
    const tick = (): void => {
      if (pending.current) {
        pending.current = false
        show(latest.current)
        timer.current = setTimeout(tick, gap.current)
      } else {
        cooling.current = false
      }
    }
    timer.current = setTimeout(tick, gap.current)
  }, [text, active])

  useEffect(() => () => clearTimeout(timer.current), [])

  return active && shown ? shown : text
}
