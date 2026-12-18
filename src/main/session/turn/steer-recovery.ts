// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { logger } from '../../platform/logger'
import type { RecoveredSteer } from './turn-events'
import type { TurnSeams } from './turn-seams'

const log = logger('turn-dispatch')

export function returnRefusedSteer(seams: Pick<TurnSeams, 'emit' | 'events'>, sessionId: string, steer: RecoveredSteer, err: unknown): void {
  log.warn(`[${sessionId.slice(0, 8)}] steer refused (${err instanceof Error ? err.message : String(err)}) — returned to the queue`)
  seams.emit({ type: 'steer.returned', sessionId, clientMsgId: steer.clientMsgId })
  seams.events.publish('steerRecovered', sessionId, steer)
}
