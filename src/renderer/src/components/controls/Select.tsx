// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { ChevronDown } from '../icons'
import { cx } from './Button'

export function Select({
  value,
  options,
  onChange,
  ariaLabel,
  tip,
  disabled,
  className
}: {
  value: string
  options: readonly { value: string; label: string }[]
  onChange: (value: string) => void
  ariaLabel: string
  tip?: string | undefined
  disabled?: boolean | undefined
  className?: string | undefined
}) {
  return (
    <span className={cx('pick sel', className)} data-tip={tip}>
      <select aria-label={ariaLabel} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="chev" />
    </span>
  )
}
