// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { trace } from '../../lib/trace'

const log = trace('thread')

export interface ViewState {
  formatted: boolean
  onToggle: () => void
}

const looksAsTyped = (bubble: Element): boolean =>
  [...bubble.querySelectorAll('*')].every((n) => n.matches('p, br') || !!n.closest('.ub-title, .iref'))

export function usePromptView(
  id: string,
  text: string
): { raw: boolean; anchor: RefObject<HTMLDivElement | null>; view: ViewState | undefined } {
  const [raw, setRaw] = useState(false)
  const [asTyped, setAsTyped] = useState(false)
  const anchor = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (text && !raw) setAsTyped(looksAsTyped(anchor.current!.firstElementChild!))
  }, [text, raw])
  const view =
    text && !asTyped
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
