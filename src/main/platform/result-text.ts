// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
const QUOTED_REPLY = /(Claude Code returned an error result):[\s\S]*/

export const withoutResultText = (text: string): string => text.replace(QUOTED_REPLY, '$1')

export function loggable(value: unknown): unknown {
  if (typeof value === 'string') return withoutResultText(value)
  if (!(value instanceof Error) || !QUOTED_REPLY.test(`${value.message}${value.stack}`)) return value
  const error = new Error(withoutResultText(value.message))
  error.stack = withoutResultText(value.stack ?? '')
  return error
}
