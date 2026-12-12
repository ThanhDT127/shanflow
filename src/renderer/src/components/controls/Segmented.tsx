// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { cx } from './Button'

export interface SegOption<T> {
  value: T
  label: ReactNode
  tip?: string | undefined
  disabled?: boolean | undefined
}

export function Segmented<T extends string | null>({
  options,
  value,
  onChange,
  ariaLabel,
  className
}: {
  options: readonly SegOption<T>[]
  value: T
  onChange: (v: T) => void
  ariaLabel: string
  className?: string | undefined
}) {
  'use no memo'
  return (
    <div className={cx('seg', className)} role="radiogroup" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={value === o.value ? 'on' : undefined}
          data-tip={o.tip}
          disabled={o.disabled}
          onClick={() => o.value !== value && onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
