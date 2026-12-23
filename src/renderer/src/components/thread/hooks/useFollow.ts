// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { isFieldTarget } from '../../lib/keyboard'
import { trace } from '../../lib/trace'
import { ROW_HEADS, dropRoom, markParked, useLanding } from './landing'
import { useOwnSend } from './ownSend'
import { usePlacement } from './rise'

const log = trace('follow')

const FOLLOW_BREAK = 80
const FOLLOW_REARM = 8
const PIN_DEADBAND = 4

const gapToBottom = (el: HTMLElement): number => el.scrollHeight - el.scrollTop - el.clientHeight
const fits = (el: HTMLElement): boolean => el.scrollHeight <= el.clientHeight

const scrollsUp = (e: KeyboardEvent): boolean =>
  e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'Home' || (e.key === ' ' && e.shiftKey)

function innerScrollsUp(t: Element, thread: Element): boolean {
  for (let el: Element | null = t; el && el !== thread; el = el.parentElement) {
    if (el.scrollTop > 0 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true
  }
  return false
}

function shrinkMark(): (el: HTMLElement) => boolean {
  let height = 0
  return (el) => {
    const shrank = el.scrollHeight < height
    height = el.scrollHeight
    return shrank
  }
}

function listenForBreaks(el: HTMLElement, release: (reason: string) => void): () => void {
  const onWheel = (e: WheelEvent): void => {
    if (e.deltaY < 0 && !innerScrollsUp(e.target as Element, el)) release('wheel')
  }
  const onClick = (e: MouseEvent): void => {
    if ((e.target as Element).closest(ROW_HEADS)) release('expand')
  }
  const onKey = (e: KeyboardEvent): void => {
    if (e.defaultPrevented || !scrollsUp(e) || isFieldTarget(e.target)) return
    if (el.contains(e.target as Node)) release('key')
  }
  el.addEventListener('wheel', onWheel, { passive: true })
  el.addEventListener('click', onClick, { passive: true })
  document.addEventListener('keydown', onKey)
  return () => {
    el.removeEventListener('wheel', onWheel)
    el.removeEventListener('click', onClick)
    document.removeEventListener('keydown', onKey)
  }
}

function everyFrame(run: () => void): () => void {
  let frame = requestAnimationFrame(function next() {
    run()
    frame = requestAnimationFrame(next)
  })
  return () => cancelAnimationFrame(frame)
}

function useFramePin(live: boolean, pin: () => void): RefObject<boolean> {
  const glued = useRef(true)
  useEffect(() => {
    glued.current = !live
    return live ? everyFrame(pin) : undefined
  }, [live])
  return glued
}

export interface Follow {
  following(): boolean
  release(reason: string): void
  engage(reason: string): void
  revealElement(el: Element, how?: ScrollIntoViewOptions): void
}

export function useFollow(
  scrollRef: RefObject<HTMLDivElement | null>,
  colRef: RefObject<HTMLDivElement | null>,
  sessionId: string,
  live: boolean
) {
  const [place, setPlace] = useState<'end' | 'near' | 'away'>('end')
  const on = useRef(true)
  const viewSeen = useRef(0)
  const seen = useRef(0)
  const floor = useRef(0)
  const [shrank] = useState(shrinkMark)

  const hold = (following: boolean, event: string, why: Record<string, unknown>): void => {
    log(event, why)
    on.current = following
    markParked(scrollRef.current!, colRef.current!, !following)
    if (!following) viewSeen.current = scrollRef.current!.clientHeight
    setPlace(following ? 'end' : 'near')
  }
  const release = (reason: string): void => {
    if (on.current && (reason === 'expand' || !fits(scrollRef.current!))) hold(false, 'break', { reason })
  }
  const moveTo = (el: HTMLElement, top: number): void => {
    el.scrollTop = top
    floor.current = el.scrollTop
    shrank(el)
  }
  const toBottom = (el: HTMLElement): void => moveTo(el, el.scrollHeight)
  const engage = (reason: string): void => {
    hold(true, 'engage', { reason })
    toBottom(scrollRef.current!)
  }
  const rearm = (gap: number, by: string): void => hold(true, 'rearm', { gap, by })
  const follow: Follow = {
    following: () => on.current,
    release,
    engage,
    revealElement: (el, how = { block: 'start' }) => {
      release('reveal')
      el.scrollIntoView(how)
    }
  }

  useLayoutEffect(() => {
    seen.current = 0
    engage('session')
  }, [sessionId])
  const view = { el: () => scrollRef.current!, col: () => colRef.current!, following: () => on.current }
  usePlacement(sessionId, {
    ...view,
    seen: () => floor.current,
    snap: () => engage('snap'),
    pin: () => toBottom(scrollRef.current!)
  })
  useLanding(sessionId, { ...view, moveTo: (top) => moveTo(scrollRef.current!, top) })
  useOwnSend(sessionId, { ...view, viewSeen: () => viewSeen.current }, (gap) => {
    if (gap <= FOLLOW_REARM) rearm(gap, 'send')
  })
  const glued = useFramePin(live, () => {
    if (on.current && gapToBottom(scrollRef.current!) > PIN_DEADBAND) toBottom(scrollRef.current!)
  })

  useEffect(() => {
    const el = scrollRef.current!
    const ro = new ResizeObserver(() => {
      if (dropRoom(el, colRef.current!)) shrank(el)
      const gap = gapToBottom(el)
      if (((shrank(el) && gap <= FOLLOW_REARM) || fits(el)) && !on.current) rearm(gap, 'shrink')
      else if (!on.current) return setPlace(gap < FOLLOW_BREAK ? 'near' : 'away')
      seen.current = Math.min(seen.current, el.scrollTop)
      if (glued.current || gap > PIN_DEADBAND) toBottom(el)
    })
    ro.observe(colRef.current!)
    ro.observe(el)
    const unlisten = listenForBreaks(el, release)
    return () => {
      ro.disconnect()
      unlisten()
    }
  }, [])

  const onScrollUpdate = (): boolean => {
    const el = scrollRef.current!
    if (dropRoom(el, colRef.current!)) shrank(el)
    const [top, gap, fell] = [el.scrollTop, gapToBottom(el), shrank(el)]
    const up = top < seen.current
    const back = top > floor.current
    seen.current = floor.current = top
    viewSeen.current = el.clientHeight
    if (gap >= FOLLOW_BREAK && up) release('scroll')
    else if (gap <= FOLLOW_REARM && (back || fell) && !on.current) rearm(gap, 'scroll')
    setPlace(gap >= FOLLOW_BREAK ? 'away' : on.current ? 'end' : 'near')
    return up
  }

  return { follow, atBottom: place !== 'away', atEnd: place === 'end', onScrollUpdate }
}
