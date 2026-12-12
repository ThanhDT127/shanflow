// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown } from '../icons'
import { RailMenu, type MenuPos } from '../sidebar/RailMenu'
import { cx } from './Button'

export interface PickOption<T> {
  value: T
  label: string
}

export function Picker<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  icon,
  tip,
  className
}: {
  value: T
  options: readonly PickOption<T>[]
  onChange: (v: T) => void
  ariaLabel: string
  icon?: ReactNode
  tip?: string | undefined
  className?: string | undefined
}) {
  const [pos, setPos] = useState<MenuPos | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const close = (): void => setPos(null)
  const open = (el: HTMLElement, fromKeyboard: boolean): void => {
    const r = el.getBoundingClientRect()
    setPos({ x: r.left, y: r.bottom, fromKeyboard })
  }
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={cx('pick', className)}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={!!pos}
        data-tip={tip}
        onClick={(e) => (pos ? close() : open(e.currentTarget, e.detail === 0))}
      >
        {icon}
        <span className="pick-v">{options.find((o) => o.value === value)?.label}</span>
        <ChevronDown className="chev" />
      </button>
      {pos && (
        <RailMenu pos={pos} onClose={close} className="pick-menu" alsoInside={[trigger]}>
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="menuitemradio"
              aria-checked={o.value === value}
              onClick={() => {
                close()
                if (o.value !== value) onChange(o.value)
              }}
            >
              {o.label}
              {o.value === value && <Check className="rm-cur" />}
            </button>
          ))}
        </RailMenu>
      )}
    </>
  )
}
