// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export type FailureKind = 'auth' | 'billing' | 'overload' | 'context' | 'refusal' | 'model' | 'engine' | 'other'

export type AuthReason = 'signed-out' | 'expired' | 'rejected' | 'verify'

export interface TurnFailure {
  authReason?: AuthReason | undefined
  kind: 'failed'
  failure: FailureKind
  message: string
  planLimit?: true
  autoContinuedAt?: number
}

export type TurnNotice = TurnFailure | { kind: 'stopped' }
