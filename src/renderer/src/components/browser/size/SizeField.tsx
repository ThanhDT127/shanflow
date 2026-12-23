// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, useState } from 'react'
import { clampSide } from './sizing'

const STEP: Partial<Record<string, number>> = { ArrowUp: 1, ArrowDown: -1 }

export function SizeField(props: { label: string; value: number; tip: string; held: boolean; onSet: (n: number) => void }): React.JSX.Element {
  const { label, value, tip, held, onSet } = props
  const [draft, setDraft] = useState<string | null>(null)
  const dropped = useRef(false)
  const justFocused = useRef(false)
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (held && document.activeElement === field.current) field.current?.blur()
  }, [held])
  const apply = (text: string | null): void => {
    setDraft(null)
    const n = Number.parseInt(text ?? '', 10)
    if (Number.isFinite(n) && clampSide(n) !== value) onSet(clampSide(n))
  }
  const step = (by: number): void => {
    const from = Number.parseInt(draft ?? '', 10)
    const n = clampSide((Number.isFinite(from) ? from : value) + by)
    setDraft(String(n))
    if (n !== value) onSet(n)
  }
  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    const by = STEP[e.key]
    if (e.key !== 'Enter' && e.key !== 'Escape' && by === undefined) return
    e.preventDefault()
    if (e.key === 'Enter') return apply(draft)
    if (by !== undefined) return step(by * (e.shiftKey ? 10 : 1))
    e.stopPropagation()
    dropped.current = true
    setDraft(null)
    e.currentTarget.blur()
  }
  return (
    <input
      ref={field}
      className="sz-n"
      inputMode="numeric"
      spellCheck={false}
      autoComplete="off"
      aria-label={label}
      data-tip={tip}
      readOnly={held}
      value={draft ?? String(value)}
      onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
      onFocus={(e) => {
        if (held) return
        justFocused.current = true
        e.currentTarget.select()
      }}
      onMouseUp={(e) => {
        if (justFocused.current) e.preventDefault()
        justFocused.current = false
      }}
      onKeyDown={held ? undefined : onKeyDown}
      onBlur={() => {
        if (!dropped.current) apply(draft)
        dropped.current = false
      }}
    />
  )
}
