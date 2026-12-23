// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { startTransition, useInsertionEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { prefersReducedMotion } from '../../lib/reducedMotion'
import { trace } from '../../lib/trace'
import type { Follow } from './useFollow'
import { WINDOW, type ThreadBlocks } from './useThreadBlocks'

const log = trace('window')

const FLASH_MS = 1600
const PREFETCH_STEP = 10
const PREFETCH_SCREENS = 3

export interface RevealHow {
  smooth?: boolean
  flash?: boolean
}

const itemSelector = (id: string): string => `[data-turn-id="${CSS.escape(id)}"], [data-item-ids~="${CSS.escape(id)}"]`

const contentY = (scroller: HTMLElement, el: HTMLElement): number =>
  el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop

export function useThreadWindow(scrollRef: RefObject<HTMLDivElement | null>, follow: Follow, view: ThreadBlocks) {
  const { limit, setLimit } = view
  const anchor = useRef<{ turn: HTMLElement | null; y: number; height: number; top: number } | null>(null)
  const seeking = useRef<({ id: string } & RevealHow) | null>(null)
  const whole = useRef(false)

  const grow = (reason: string, to: number): void => {
    follow.release(reason)
    const el = scrollRef.current!
    const turn = el.querySelector<HTMLElement>('.turn')
    anchor.current = { turn, y: turn ? contentY(el, turn) : 0, height: el.scrollHeight, top: el.scrollTop }
    log(reason, { from: limit, to })
    if (reason === 'prefetch') startTransition(() => setLimit(to))
    else setLimit(to)
  }

  const seek = (): void => {
    const want = seeking.current
    if (!want) return
    seeking.current = null
    const el = scrollRef.current!.querySelector<HTMLElement>(itemSelector(want.id))
    if (!el) return
    log('reveal', { id: want.id })
    const above = el.previousElementSibling as HTMLElement | null
    above?.style.setProperty('content-visibility', 'visible')
    follow.revealElement(el, { block: 'start', behavior: want.smooth && !prefersReducedMotion() ? 'smooth' : 'auto' })
    if (!want.flash) return
    el.classList.add('open-at-flash')
    setTimeout(() => el.classList.remove('open-at-flash'), FLASH_MS)
  }

  useInsertionEffect(() => {
    if (anchor.current) scrollRef.current!.style.overflowAnchor = 'none'
  }, [limit])

  useLayoutEffect(() => {
    const el = scrollRef.current!
    const at = anchor.current
    if (at) {
      el.scrollTop = at.turn?.isConnected ? el.scrollTop + contentY(el, at.turn) - at.y : el.scrollHeight - at.height + at.top
      el.style.overflowAnchor = ''
      log('anchor-restore', { limit, top: el.scrollTop })
      anchor.current = null
    }
    seek()
  }, [limit])

  const loadEarlier = (): void => grow('load-earlier', limit + WINDOW)

  const revealItem = (id: string, how: RevealHow = {}): void => {
    seeking.current = { id, ...how }
    const need = view.blocksFrom(id)
    if (need > limit) return grow('reveal-grow', Math.ceil(need / WINDOW) * WINDOW)
    seek()
  }

  const scrolledTo = (top: number, up: boolean): void => {
    const near = scrollRef.current!.clientHeight * PREFETCH_SCREENS
    if (up && top < near && view.start > 0 && !anchor.current) grow('prefetch', limit + PREFETCH_STEP)
    else if (!up && limit > WINDOW && follow.following() && !whole.current) setLimit(WINDOW)
  }

  const showWhole = (on: boolean): void => {
    whole.current = on
    if (on && view.start > 0) grow('show-whole', Infinity)
  }

  return { loadEarlier, revealItem, scrolledTo, showWhole }
}
