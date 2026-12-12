// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { MessageKey } from '@shared/i18n'
import { getT } from './index'

export function withText<B extends object, R extends Partial<Record<string, MessageKey>>>(base: B, keys: R): B & { [K in keyof R]: string } {
  for (const [field, key] of Object.entries(keys))
    Object.defineProperty(base, field, { get: () => getT()(key as MessageKey), enumerable: true, configurable: true })
  return base as B & { [K in keyof R]: string }
}

export const textRecord = <R extends Partial<Record<string, MessageKey>>>(keys: R): { readonly [K in keyof R]: string } => withText({}, keys)

export const opt = <V>(value: V, key: MessageKey): { value: V; label: string } => withText({ value }, { label: key })
