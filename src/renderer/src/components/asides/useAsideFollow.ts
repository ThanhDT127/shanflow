// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'

const PIN_SLACK = 24
const AWAY = 80

const gapToEnd = (el: HTMLElement): number => el.scrollHeight - el.scrollTop - el.clientHeight

export function useAsideFollow(scrollRef: RefObject<HTMLDivElement | null>, asideId: string | undefined, askedAt: number | undefined) {
  const pinned = useRef(true)
  const far = useRef(false)
  const [away, setAway] = useState(false)
  const [atEnd, setAtEnd] = useState(true)

  const mark = (on: boolean): void => {
    far.current = on
    setAway(on)
    setAtEnd(pinned.current)
  }
  const pin = (): void => {
    const el = scrollRef.current!
    el.scrollTop = el.scrollHeight
  }
  const toEnd = (): void => {
    pinned.current = true
    mark(false)
    pin()
  }

  useLayoutEffect(toEnd, [asideId])
  useLayoutEffect(() => {
    if (pinned.current) pin()
  }, [askedAt])

  useEffect(() => {
    const el = scrollRef.current!
    const follow = new MutationObserver(() => {
      if (pinned.current) pin()
      else if (!far.current && gapToEnd(el) >= AWAY) mark(true)
    })
    follow.observe(el, { childList: true, subtree: true, characterData: true })
    return () => follow.disconnect()
  }, [])

  const onScroll = (): void => {
    const gap = gapToEnd(scrollRef.current!)
    pinned.current = gap < PIN_SLACK
    mark(gap >= AWAY)
  }

  return { onScroll, away, atEnd, toEnd, following: () => pinned.current }
}
