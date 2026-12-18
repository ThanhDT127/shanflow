// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { FailureKind, TurnFailure } from '@shared/protocol'

export const isAgyVerifyReply = (text: string): boolean => /^\W*verification required\W*$/i.test(text.trim())

export interface FailureEffect {
  reopen?: true | undefined
}

export interface FailureCopy {
  authReason?: TurnFailure['authReason']
  failure: FailureKind
  message: string
  planLimit?: true | undefined
  effect?: FailureEffect | undefined
  passing?: true | undefined
}

export type AgyTurnEnd = { end: 'completed' } | { end: 'interrupted' } | { end: 'failed' | 'planLimit'; copy: FailureCopy }

export const AGY_STOPPED_MESSAGE = 'Antigravity stopped unexpectedly.'

const other = (message: string, effect?: FailureEffect): FailureCopy => ({ failure: 'other', message, ...(effect ? { effect } : {}) })

const RULES: readonly (readonly [RegExp, FailureCopy])[] = [
  [/Error 429\b|RESOURCE_EXHAUSTED/, { failure: 'other', message: 'Gemini’s rate limit or quota was reached.', planLimit: true }],
  [/Error 50[03]\b|Status: (?:INTERNAL|UNAVAILABLE)/, { failure: 'overload', message: 'Gemini is having trouble. Try again.', passing: true }],
  [/Error 404\b|Status: NOT_FOUND/, { failure: 'overload', message: 'Gemini dropped the request. Try again.', passing: true }],
  [/network issue|error sending request|connection refused|ECONNREFUSED|ENOTFOUND/i, { ...other('Couldn’t reach Gemini.'), passing: true }],
  [/agent max token limit/i, { failure: 'context', message: 'The conversation is too long for this model.' }],
  [/model output error/i, other('Gemini stopped without finishing (length or safety limit).')],
  [/Output retries exhausted/i, other('Gemini couldn’t write a reply. Try again.')]
]

export function knownFailure(text: string): FailureCopy | undefined {
  return RULES.find(([test]) => test.test(text))?.[1]
}

export const stoppedCopy = (): FailureCopy => other(AGY_STOPPED_MESSAGE, { reopen: true })

export function failureNotice(copy: FailureCopy): TurnFailure {
  return { kind: 'failed', ...(copy.authReason && { authReason: copy.authReason }), failure: copy.failure, message: copy.message, ...(copy.planLimit ? { planLimit: true } : {}) }
}
