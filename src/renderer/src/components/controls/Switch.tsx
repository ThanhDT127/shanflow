// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { cx } from './Button'

export interface SwitchProps {
  on: boolean
  onChange: (on: boolean) => void
  ariaLabel: string
  risk?: boolean | undefined
  disabled?: boolean | undefined
  tip?: string | undefined
  className?: string | undefined
  ref?: React.Ref<HTMLButtonElement> | undefined
}

export function Switch({ on, onChange, ariaLabel, risk, disabled, tip, className, ref }: SwitchProps) {
  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={ariaLabel}
      disabled={disabled}
      data-tip={tip}
      className={switchClass(on, risk, className)}
      onClick={() => onChange(!on)}
    >
      <i />
    </button>
  )
}

export const switchClass = (on: boolean, risk?: boolean, extra?: string): string =>
  cx('switch', on && 'on', risk && 'risk', extra)

export function SwitchMark({ on, risk, mini }: { on: boolean; risk?: boolean; mini?: boolean }): ReactNode {
  return (
    <span className={switchClass(on, risk, mini ? 'mini' : undefined)} aria-hidden="true">
      <i />
    </span>
  )
}
