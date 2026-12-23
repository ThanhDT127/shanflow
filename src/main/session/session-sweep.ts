// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { logger } from '../platform/logger'

const log = logger('session-sweep')

export type SweepTier = 'engine' | 'content' | 'host'

const TIER_ORDER: readonly SweepTier[] = ['engine', 'content', 'host']

interface SweepDisposer {
  name: string
  tier: SweepTier
  dispose: (sessionId: string) => void
}

export class SessionSweepRegistry {
  private readonly disposers: SweepDisposer[] = []

  public register(tier: SweepTier, name: string, dispose: (sessionId: string) => void): void {
    this.disposers.push({ name, tier, dispose })
  }

  public registeredNames(): string[] {
    return this.disposers.map((d) => d.name)
  }

  public sweep(sessionId: string): void {
    for (const tier of TIER_ORDER) {
      for (const d of this.disposers) if (d.tier === tier) disposeOne(d, sessionId)
    }
  }
}

function disposeOne(d: SweepDisposer, sessionId: string): void {
  try {
    d.dispose(sessionId)
  } catch (err) {
    log.warn(`[${sessionId.slice(0, 8)}] sweep ${d.name} failed: ${err instanceof Error ? err.message : String(err)}`)
  }
}
