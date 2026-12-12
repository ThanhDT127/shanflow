// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { InputHTMLAttributes, Ref } from 'react'
import { cx } from './Button'

export function Field({
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & {
  ref?: Ref<HTMLInputElement> | undefined
}) {
  return <input className={cx('field', className)} {...rest} />
}
