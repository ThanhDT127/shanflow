// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import type { Chord } from '@shared/shortcuts/chord'
import { ownKeyTip } from '../lib/keyHint'

export type ButtonVariant = 'secondary' | 'primary' | 'danger' | 'ghost' | 'default'

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  variant?: ButtonVariant | undefined
  small?: boolean | undefined
  tip?: string | undefined
  keys?: Chord | undefined
  submit?: boolean | undefined
  ref?: Ref<HTMLButtonElement> | undefined
}

export const cx = (...parts: (string | false | null | undefined)[]): string => parts.filter(Boolean).join(' ')

function tipProps(tip: string | undefined, keys: Chord | undefined, children: ReactNode): Record<string, string> {
  const name = tip ?? (keys && typeof children === 'string' ? children : undefined)
  return { ...(name ? { 'data-tip': name } : {}), ...(keys ? ownKeyTip(keys) : {}) }
}

export function Button({ variant = 'secondary', small, tip, keys, submit, className, children, ...rest }: ButtonProps) {
  return (
    <button
      type={submit ? 'submit' : 'button'}
      className={cx('btn', variant !== 'secondary' && variant, small && 'sm', className)}
      {...tipProps(tip, keys, children)}
      {...rest}
    >
      {children}
    </button>
  )
}

export function IconButton({ label, className, ...rest }: Omit<ButtonProps, 'tip' | 'aria-label'> & { label: string }) {
  return <Button tip={label} aria-label={label} className={cx('icon', className)} {...rest} />
}
