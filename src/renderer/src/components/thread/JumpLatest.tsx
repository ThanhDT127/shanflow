// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown } from '../icons'
import { ownKeyTip } from '../lib/keyHint'
import { useT } from '../../i18n'

const SAID_MS = 2000
const WORDS = { sent: 'thread.jumpLatest.sent', queued: 'thread.jumpLatest.queued' } as const

interface JumpLatestProps {
  away: boolean
  atEnd: boolean
  send: { n: number; word?: keyof typeof WORDS | undefined } | undefined
  following: () => boolean
  onJump: () => void
  endKey?: boolean
}

export function JumpLatest({ away, atEnd, send, following, onJump, endKey }: JumpLatestProps) {
  const t = useT()
  const [word, setWord] = useState<keyof typeof WORDS>('sent')
  const [saying, setSaying] = useState(false)
  const heard = useRef(send?.n)

  useLayoutEffect(() => {
    if (send?.n === heard.current) return
    heard.current = send?.n
    const says = !!send?.word && !following()
    setSaying(says)
    if (!says) return
    setWord(send.word!)
    const over = setTimeout(() => setSaying(false), SAID_MS)
    return () => clearTimeout(over)
  }, [send?.n])

  useEffect(() => {
    if (atEnd) setSaying(false)
  }, [atEnd])

  const jump = (): void => {
    setSaying(false)
    onJump()
  }

  return (
    <div className="jump-seat">
      <button
        className={`scroll-latest${away || saying ? ' show' : ''}${saying ? ' said' : ''}`}
        onClick={jump}
        aria-label={t('thread.jumpLatest.label')}
        data-tip={t('thread.jumpLatest.tip')}
        {...(endKey ? ownKeyTip({ key: 'End' }) : {})}
      >
        <span className="jump-word">{t(WORDS[word])}</span>
        <ChevronDown />
      </button>
      <span className="vh" aria-live="polite">
        {saying ? t(WORDS[word]) : ''}
      </span>
    </div>
  )
}
