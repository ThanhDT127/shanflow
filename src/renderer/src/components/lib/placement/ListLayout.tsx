// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { layoutRect } from '../../../fontScale'
import { useT } from '../../../i18n'
import { useEscape } from '../overlay/escape'
import { DragEdge } from './DragEdge'
import { liveWidth } from './liveWidth'
import { clampList, LIST_RANGE, type ListTool, type ListWidth } from './listRange'

export const LIST_STOP = 560
const LIST_ITEM_MIN = 260

export interface ListStop {
  wide: boolean
  beside: boolean
  toggle(): void
  list: ListWidth
  solo: boolean
  setSolo(on: boolean): void
}

const StopContext = createContext<ListStop | null>(null)
export const ListStopProvider = StopContext.Provider
export const useListStop = (): ListStop | null => useContext(StopContext)

export function useWide(el: HTMLElement | null, guess = false, from = LIST_STOP): boolean {
  const [wide, setWide] = useState(guess)
  useLayoutEffect(() => {
    if (!el) return undefined
    const measure = (): void => {
      const w = layoutRect(el).width
      if (w > 0) setWide(w >= from)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [el, from])
  return wide
}

export function useProbeHost(closest?: string): [HTMLElement | null, ReactNode] {
  const [host, setHost] = useState<HTMLElement | null>(null)
  const probeRef = useCallback(
    (el: HTMLElement | null) => setHost((closest ? el?.closest<HTMLElement>(closest) : el?.parentElement) ?? null),
    [closest]
  )
  return [host, <i ref={probeRef} className="lt-probe" hidden />]
}

interface StopInput {
  wide: boolean
  off: boolean
  flipOff: () => void
  list: ListWidth
  open: boolean
  itemKey?: unknown
  routerEsc?: boolean
}

export function useStopState({ wide, off, flipOff, list, open, itemKey, routerEsc = false }: StopInput): ListStop {
  const [held, setSolo] = useState(false)
  const solo = held && wide
  useEscape(solo && !routerEsc, () => setSolo(false), true)
  useLayoutEffect(() => setSolo(false), [itemKey, wide])
  return {
    wide,
    beside: wide && !off && open && !solo,
    toggle: () => (solo ? setSolo(false) : flipOff()),
    list,
    solo,
    setSolo
  }
}

export function useLocalListWidth(tool: ListTool): ListWidth {
  const range = LIST_RANGE[tool]
  const [px, setPx] = useState<number | null>(null)
  return { tool, range, css: `${clampList(range, px ?? range.opening)}px`, set: setPx }
}

export function useLocalListSplit(
  tool: ListTool,
  open: boolean,
  at: { itemKey?: unknown; host?: string } = {}
): { stop: ListStop; probe: ReactNode } {
  const [host, probe] = useProbeHost(at.host)
  const wide = useWide(host)
  const [off, setOff] = useState(false)
  const list = useLocalListWidth(tool)
  const stop = useStopState({ wide, off, flipOff: () => setOff((o) => !o), list, open, itemKey: at.itemKey })
  return { stop, probe }
}

export function ListEdge({ list, box, room }: { list: ListWidth; box: () => HTMLElement | null; room?: () => number }): React.JSX.Element {
  const t = useT()
  const rowRoom = (): number => {
    const row = layoutRect(box()!.parentElement!).width
    return row > 0 ? row - LIST_ITEM_MIN : Infinity
  }
  const roomOf = room ?? rowRoom
  return (
    <DragEdge
      side="right"
      className="list-edge"
      label={t('files.resizeList')}
      min={() => list.range.min}
      max={() => Math.min(list.range.max, roomOf())}
      width={() => layoutRect(box()!).width}
      live={liveWidth(() => [[box(), 'width', (px) => `${px}px`]])}
      set={(px) => {
        const cap = Math.floor(roomOf())
        if (px == null || px < cap || layoutRect(box()!).width < cap - 1) list.set(px == null ? null : Math.min(px, cap))
      }}
    />
  )
}

export function SplitLayout({ stop, list, item, tool }: { stop: ListStop; list: ReactNode; item: ReactNode; tool?: string }): React.JSX.Element {
  const col = useRef<HTMLDivElement>(null)
  const alone = item == null
  return (
    <div className={alone ? 'lt-split alone' : 'lt-split'} style={{ '--lt-list-w': stop.list.css } as React.CSSProperties}>
      {(alone || stop.beside) && (
        <div className="lt-col" ref={col}>
          <div className="lt-scroll">{list}</div>
          {!alone && <ListEdge list={stop.list} box={() => col.current} />}
        </div>
      )}
      {!alone && (
        <div className="lt-main" data-tool={tool}>
          {item}
        </div>
      )}
    </div>
  )
}
