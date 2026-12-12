// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect, useRef, useState } from 'react'
import { MarkdownText } from '../thread/MarkdownText'
import { useT } from '../../i18n'

const HEAD_CHARS = 4_000

function briefHead(prompt: string): string {
  if (prompt.length <= HEAD_CHARS) return prompt
  const cut = prompt.lastIndexOf('\n', HEAD_CHARS)
  return prompt.slice(0, cut > 0 ? cut : HEAD_CHARS)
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
  const textRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = textRef.current
    if (el) setOverflowing(el.scrollHeight > el.clientHeight + 1)
  }, [prompt])
  return (
    <div className={`ad-prompt${expanded ? ' expanded' : ''}`}>
      <span className="ad-prompt-label lbl">{t('schedules.bg.taskFrom', { from: from ?? t('schedules.bg.mainAgent') })}</span>
      <div className="brief-text" ref={textRef}>
        <MarkdownText text={expanded ? prompt : briefHead(prompt)} whole={expanded} />
      </div>
      {overflowing && (
        <button className="brief-more" type="button" onClick={() => setExpanded((v) => !v)}>
          {t(expanded ? 'common.showLess' : 'common.showMore')}
        </button>
      )}
    </div>
  )
}
