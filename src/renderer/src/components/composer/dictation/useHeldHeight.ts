// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect, useRef, type RefObject } from 'react'

function holdHeight(el: HTMLElement): () => void {
  const width = el.offsetWidth
  const resized = new ResizeObserver(() => {
    if (el.offsetWidth !== width) letGo()
  })
  const letGo = (): void => {
    resized.disconnect()
    el.style.minHeight = ''
  }
  el.style.minHeight = getComputedStyle(el).height
  resized.observe(el)
  return letGo
}

export function useHeldHeight(el: RefObject<HTMLElement | null>, held: boolean): () => void {
  const letGo = useRef(() => {})
  useLayoutEffect(() => {
    if (!held) letGo.current()
  }, [held])
  return () => {
    letGo.current = holdHeight(el.current!)
  }
}
