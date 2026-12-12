// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { MessageKey } from './catalog'

export type MessageParams = Record<string, string | number | Date>

export interface Translator {
  readonly locale: string
  t(key: MessageKey, params?: MessageParams): string
  date(value: Date | number, opts?: Intl.DateTimeFormatOptions): string
  time(value: Date | number, opts?: Intl.DateTimeFormatOptions): string
  number(n: number, opts?: Intl.NumberFormatOptions): string
  relative(value: number, unit: Intl.RelativeTimeFormatUnit): string
  list(items: string[], type?: 'conjunction' | 'disjunction'): string
}

export interface LocalizedText {
  key: MessageKey
  params?: MessageParams
}
