// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect, useRef, useState } from 'react'
import { useStore, type ThreadItem } from '../../store'
import { messageReveal } from '../thread/hooks/messageReveal'
import { yourMessages } from '../../store/your-messages'
import { useDismiss } from '../lib/overlay/useDismiss'
import { isComposing } from '../lib/keyboard'
import { useT } from '../../i18n'

type Sent = Extract<ThreadItem, { role: 'user' }>

const NONE: ThreadItem[] = []
const counted = new WeakMap<readonly ThreadItem[], number>()


function countOf(items: readonly ThreadItem[]): number {
  let n = counted.get(items)
  if (n === undefined) counted.set(items, (n = yourMessages(items).length))
  return n
}

const firstLine = (text: string): string => text.trim().split('\n', 1)[0]!

export type TurnList = ReturnType<typeof useTurnList>

export function useTurnList(sessionId: string) {
  const [held, setPop] = useState<{ sid: string; rows: Sent[]; hi: number } | null>(null)
  const pop = held?.sid === sessionId ? held : null
  const btn = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const close = (): void => setPop(null)
  useDismiss(!!pop, [btn, list], close)

  const open = (): void => {
    const rows = yourMessages(useStore.getState().threads[sessionId] ?? NONE)
    const at = rows.findIndex((m) => m.id === messageReveal(sessionId)?.reading(rows.map((r) => r.id)))
    setPop({ sid: sessionId, rows, hi: at < 0 ? rows.length - 1 : at })
  }
  const pick = (i: number): void => {
    const id = pop!.rows[i]!.id
    close()
    messageReveal(sessionId)?.reveal(id)
  }
  const select = (hi: number): void => setPop((p) => p && { ...p, hi: Math.max(0, Math.min(p.rows.length - 1, hi)) })
  const onKey = (e: React.KeyboardEvent): void => {
    if (!pop || isComposing(e) || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') select(pop.hi + (e.key === 'ArrowDown' ? 1 : -1))
    else if (e.key === 'Enter') pick(pop.hi)
    else return
    e.preventDefault()
    e.stopPropagation()
  }

  const opened = !!pop
  useLayoutEffect(() => {
    if (opened) list.current!.scrollTop = list.current!.scrollHeight
  }, [opened])
  useLayoutEffect(() => {
    if (pop) list.current!.children[pop.hi]?.scrollIntoView({ block: 'nearest' })
  }, [pop?.hi])

  return { sessionId, pop, btn, list, open, close, pick, select, onKey }
}

export function TurnHistory({ turns }: { turns: TurnList }): React.JSX.Element | null {
  const { sessionId, pop, btn, list, open, close, pick, select } = turns
  const count = useStore((s) => countOf(s.threads[sessionId] ?? NONE))
  const t = useT()
  if (!count) return null
  return (
    <>
      <button
        ref={btn}
        className="turn-no"
        data-tip={t('composer.turns.tip')}
        aria-label={t('composer.turns.label', { count })}
        aria-haspopup="listbox"
        aria-expanded={!!pop}
        aria-controls={pop ? 'turn-history' : undefined}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => (pop ? close() : open())}
      >
        {count}
      </button>
      {pop && (
        <div ref={list} id="turn-history" className="th-pop" role="listbox" aria-label={t('composer.turns.tip')}>
          {pop.rows.map((m, i) => (
            <div
              key={m.id}
              role="option"
              aria-selected={i === pop.hi}
              className={`th-row${i === pop.hi ? ' hi' : ''}`}
              onMouseMove={() => i !== pop.hi && select(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(i)}
            >
              <span className="n">{i + 1}</span>
              <span className="t">{firstLine(m.text)}</span>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
