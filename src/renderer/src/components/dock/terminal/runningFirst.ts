// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SmartRunView, TerminalInfo } from '@shared/protocol'

export const runningFirst = <T>(items: readonly T[], up: (item: T) => boolean): T[] => [
  ...items.filter(up),
  ...items.filter((i) => !up(i))
]
export const shellRunning = (t: TerminalInfo): boolean => t.busy && !t.exit
export const runRunning = (r: SmartRunView): boolean => r.status === 'running'
