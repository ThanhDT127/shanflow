// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect, useRef } from 'react'
import { useStore } from '../../../store'
import { layoutRect } from '../../../fontScale'

export const ROW_HEADS = '.act-h.expandable, .think.live > .act-h, .tf-toggle'

interface LandingPorts {
  el(): HTMLElement
  col(): HTMLElement
  following(): boolean
  moveTo(top: number): void
}

const turns = (col: HTMLElement): NodeListOf<HTMLElement> => col.querySelectorAll('.turn, .answer-turn')
function end(col: HTMLElement): number {
  const flow = col.querySelector('.col-flow')!
  return layoutRect(flow.lastElementChild ?? flow).bottom
}

function keepRoom(el: HTMLElement, col: HTMLElement, top: number): void {
  const short = top + el.clientHeight - el.scrollHeight
  if (short > 0) col.style.minHeight = `${layoutRect(col).height + short}px`
}

export function markParked(el: HTMLElement, col: HTMLElement, parked: boolean): void {
  el.toggleAttribute('data-parked', parked)
  if (!parked) col.style.minHeight = ''
}

export function dropRoom(el: HTMLElement, col: HTMLElement): boolean {
  if (!col.style.minHeight) return false
  const flow = col.querySelector('.col-flow')!
  const bottom = flow.nextElementSibling ? layoutRect(flow.nextElementSibling).top : layoutRect(col).bottom
  const empty = bottom - layoutRect(flow).bottom
  if (el.scrollHeight - el.scrollTop - el.clientHeight < empty) return false
  col.style.minHeight = ''
  return true
}

function reading(el: HTMLElement, opened: number): number {
  const { top, bottom } = layoutRect(el)
  const at = top + opened - el.scrollTop
  return at > top && at < bottom ? at : (top + bottom) / 2
}

export function useLanding(sessionId: string, ports: LandingPorts): void {
  const rise = useStore((s) => s.rises[sessionId])
  const opened = useRef(0)
  const before = useRef<{ end: number; reading: number }>(undefined)
  useLayoutEffect(() => {
    const el = ports.el()
    opened.current = 0
    const onClick = (e: MouseEvent): void => {
      const head = (e.target as Element).closest(ROW_HEADS)
      if (head) opened.current = layoutRect(head).top - layoutRect(el).top + el.scrollTop
    }
    el.addEventListener('click', onClick, { passive: true })
    const unsubscribe = useStore.subscribe((s, was) => {
      if (s.rises[sessionId] === was.rises[sessionId] || ports.following()) return
      before.current = { end: end(ports.col()), reading: reading(el, opened.current) }
    })
    return () => {
      el.removeEventListener('click', onClick)
      unsubscribe()
    }
  }, [sessionId])
  useLayoutEffect(() => {
    const was = before.current
    before.current = undefined
    if (!was) return
    const below = [...turns(ports.col())].at(-1)
    if (!below?.matches('.assist')) return
    const moved = end(ports.col()) - was.end
    if (layoutRect(below).top - moved > was.reading) return
    const top = ports.el().scrollTop + moved
    keepRoom(ports.el(), ports.col(), top)
    ports.moveTo(top)
  }, [rise])
}
