// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ErrCode } from './wire'

export class CallError extends Error {
  public constructor(
    public readonly code: ErrCode,
    message: string
  ) {
    super(message)
  }
}

export const MAX_ID = 200
export const MAX_TEXT = 100_000

export const desktopOnly = (what: string): CallError => new CallError('desktop-only', what)

export function id(args: unknown[], i: number): string {
  const v = args[i]
  if (typeof v !== 'string' || !v || v.length > MAX_ID) throw new CallError('bad-args', `argument ${i}`)
  return v
}
