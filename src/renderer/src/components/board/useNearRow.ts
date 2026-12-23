// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState, type RefObject } from 'react'

const NEAR = '800px 0px'

export interface NearRow {
  readonly near: boolean
  readonly height: number
}

export function useNearRow(ref: RefObject<HTMLElement | null>, start: NearRow, windowed: boolean): NearRow {
  const [row, setRow] = useState(start)
  useEffect(() => {
    const el = ref.current
    if (!windowed || !el) return undefined
    const seen = new IntersectionObserver(
      (entries) => {
        const near = entries.at(-1)!.isIntersecting
        setRow((was) => (was.near === near ? was : { near, height: el.offsetHeight }))
      },
      { root: el.closest('.bd-area'), rootMargin: NEAR }
    )
    seen.observe(el)
    return () => seen.disconnect()
  }, [ref, windowed])
  return windowed ? row : { near: true, height: 0 }
}
