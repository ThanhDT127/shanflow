// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { cx } from './Button'

interface BoxProps {
  checked: boolean
  onChange: (checked: boolean) => void
  children: ReactNode
  disabled?: boolean | undefined
  className?: string | undefined
}

export function Checkbox({ checked, onChange, children, disabled, className }: BoxProps) {
  return (
    <label className={cx('chk', className)}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  )
}

export function Radio({
  name,
  checked,
  onChange,
  children,
  disabled,
  className
}: Omit<BoxProps, 'onChange'> & { name: string; onChange: () => void }) {
  return (
    <label className={cx('chk', className)}>
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onChange} />
      <span>{children}</span>
    </label>
  )
}
