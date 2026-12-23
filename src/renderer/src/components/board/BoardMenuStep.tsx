// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, type ReactNode } from 'react'
import { focusChecked, menuItems, roveMenu } from '../lib/menu-nav'
import { Tick } from '../sidebar/menu-glyphs'
import { BoardHeadGlyph } from './BoardGlyphs'

export function BoardMenuChoice({ on, label, pick }: { on: boolean; label: string; pick: () => void }) {
  return (
    <button role="menuitemcheckbox" aria-checked={on} onClick={pick}>
      <span className="bd-mname">{label}</span>
      <Tick on={on} />
    </button>
  )
}

export function BoardMenuInto({ label, value, onOpen }: { label: string; value?: string | undefined; onOpen: () => void }) {
  return (
    <button className="rail-sub-trigger" aria-haspopup="menu" onClick={onOpen} onKeyDown={(e) => e.key === 'ArrowRight' && onOpen()}>
      {label}
      {value && <span className="rm-val bd-mname">{value}</span>}
      <span className="rail-chev">›</span>
    </button>
  )
}

export function BoardMenuStep({ label, onBack, children }: { label: string; onBack?: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const field = ref.current!.querySelector('input')
    if (field) field.focus()
    else focusChecked(ref.current!)
  }, [])
  return (
    <div ref={ref} role="menu" aria-label={label} onKeyDown={(e) => roveMenu(e, menuItems(ref.current!))}>
      {onBack && (
        <button role="menuitem" className="bd-mback" onClick={onBack}>
          <BoardHeadGlyph kind="back" />
          {label}
        </button>
      )}
      {children}
    </div>
  )
}
