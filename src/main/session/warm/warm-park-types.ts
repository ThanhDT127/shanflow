// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { WarmDescriptor } from '@shared/protocol'
import type { AgentRun } from '../../ports'

export interface ParkedRun {
  run: AgentRun
  fingerprint: string
  timer: ReturnType<typeof setTimeout>
}

export interface WarmTrace {
  fingerprint?: string | undefined
  lastWarm?: WarmDescriptor | undefined
  replaced?: { trace?: WarmDescriptor | undefined; persisted?: WarmDescriptor | undefined } | undefined
}
