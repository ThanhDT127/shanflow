// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { trace } from '../../lib/trace'

const log = trace('thread')

export interface ViewState {
  formatted: boolean
  onToggle: () => void
}

const looksAsTyped = (bubble: Element): boolean =>
  [...bubble.querySelectorAll('*')].every((n) => n.matches('p, br') || !!n.closest('.ub-title, .iref, .path'))

export function usePromptView(
  id: string,
  text: string
): { raw: boolean; anchor: RefObject<HTMLDivElement | null>; view: ViewState | undefined } {
  const [raw, setRaw] = useState(false)
  const [switches, setSwitches] = useState(false)
  const anchor = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!text || switches) return
    const bubble = anchor.current!.firstElementChild!
    const measure = (): void => {
      if (!looksAsTyped(bubble)) setSwitches(true)
    }
    measure()
    const redrawn = new MutationObserver(measure)
    redrawn.observe(bubble, { childList: true, subtree: true })
    return () => redrawn.disconnect()
  }, [text, switches])
  const view =
    text && switches
      ? {
          formatted: !raw,
          onToggle: () => {
            log('user-view', { id, to: raw ? 'formatted' : 'raw' })
            setRaw((v) => !v)
          }
        }
      : undefined
  return { raw, anchor, view }
}
