// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { MarkdownText } from '../thread/MarkdownText'
import { useT } from '../../i18n'

const HEAD_CHARS = 4_000

function briefHead(prompt: string): string {
  if (prompt.length <= HEAD_CHARS) return prompt
  const cut = prompt.lastIndexOf('\n', HEAD_CHARS)
  return prompt.slice(0, cut > 0 ? cut : HEAD_CHARS)
}

function usePinned(expanded: boolean, end: RefObject<HTMLElement | null>): boolean {
  const [pinned, setPinned] = useState(false)
  useEffect(() => {
    const el = end.current
    if (!expanded || !el) return
    const seen = new IntersectionObserver(([e]) => setPinned(!e!.isIntersecting))
    seen.observe(el)
    return () => seen.disconnect()
  }, [expanded, end])
  return expanded && pinned
}

export function DelegatedTask({
  prompt,
  from
}: {
  prompt: string
  from?: string
}) {
  const t = useT()
  const [expanded, setExpanded] = useState(false)
  const [overflowing, setOverflowing] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLDivElement>(null)
  const endRef = useRef<HTMLSpanElement>(null)
  const collapsed = useRef(false)
  const pinned = usePinned(expanded, endRef)
  useLayoutEffect(() => {
    const el = textRef.current
    if (el) setOverflowing(el.scrollHeight > el.clientHeight + 1)
  }, [prompt])
  useLayoutEffect(() => {
    if (expanded || !collapsed.current) return
    collapsed.current = false
    boxRef.current?.scrollIntoView({ block: 'nearest' })
  }, [expanded])
  const toggle = (): void => {
    collapsed.current = expanded
    setExpanded(!expanded)
  }
  return (
    <div className={`ad-prompt${expanded ? ' expanded' : ''}`} ref={boxRef}>
      <span className="ad-prompt-label lbl">{t('schedules.bg.taskFrom', { from: from ?? t('schedules.bg.mainAgent') })}</span>
      <div className="brief-text" ref={textRef}>
        <MarkdownText text={expanded ? prompt : briefHead(prompt)} whole={expanded} />
      </div>
      {overflowing && (
        <div className={`brief-foot${pinned ? ' stuck' : ''}`}>
          <button className="brief-more" type="button" onClick={toggle}>
            {t(expanded ? 'common.showLess' : 'common.showMore')}
          </button>
        </div>
      )}
      <span className="brief-end" ref={endRef} aria-hidden="true" />
    </div>
  )
}
