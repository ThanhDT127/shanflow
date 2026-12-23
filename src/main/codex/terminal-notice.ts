// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { failureNotice, turnErrorCopy } from './errors'
import type { Turn } from './server/protocol/v2/Turn'

export const stoppedId = (id: string): string => `${id}:stopped`

export function terminalNotice(turn: Turn) {
  if (turn.status === 'interrupted') return { id: stoppedId(turn.id), notice: { kind: 'stopped' as const } }
  if (turn.status !== 'failed') return undefined
  const notice = failureNotice(turnErrorCopy(turn.error))
  if (turn.error?.codexErrorInfo === 'usageLimitExceeded') notice.planLimit = true
  return { id: `${turn.id}:error`, notice }
}
