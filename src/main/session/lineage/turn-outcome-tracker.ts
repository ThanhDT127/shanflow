// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent, ChildOutcome, ExternalEngine, Session } from '@shared/protocol'
import { isExternalEngine, sessionEngine } from '@shared/engines'
import { externalEngine, limitFeed, type Ports } from '../../ports'
import type { TurnFacts } from '../turn/turn-ends'

type TrackerPorts = Pick<Ports, 'codexEngine' | 'antigravityEngine'>

const epochMs = (at: number): number => (at < 1e12 ? at * 1000 : at)

export class TurnOutcomeTracker {
  private claudeResetAt: number | undefined

  public constructor(
    private readonly ports: TrackerPorts,
    private readonly now: () => number = () => Date.now()
  ) {}

  public observe(e: AgentEvent): void {
    if (e.type === 'rate.limit' && e.status === 'rejected' && e.resetsAt !== undefined)
      this.claudeResetAt = epochMs(e.resetsAt)
  }

  public async outcome(child: Session, facts: TurnFacts): Promise<ChildOutcome> {
    const engine = sessionEngine(child)
    const external = isExternalEngine(engine) ? engine : undefined
    if (facts.walled) {
      const resetsAt = external ? await this.engineResetAt(external) : this.claudeResetAt
      return resetsAt === undefined || resetsAt <= this.now() ? { kind: 'limit' } : { kind: 'limit', resetsAt }
    }
    if (facts.error === undefined) return facts.interrupted || facts.stopped ? { kind: 'stopped' } : { kind: 'finished' }
    if (!(await this.signedOut(external, facts))) return { kind: 'failed' }
    const reason = facts.authReason === 'terms' || facts.authReason === 'org-ended' ? { reason: facts.authReason } : {}
    return { kind: 'signed-out', ...reason }
  }

  private async signedOut(external: ExternalEngine | undefined, facts: TurnFacts): Promise<boolean> {
    if (facts.authReason) return true
    if (!external) return false
    const state = (await externalEngine(this.ports, external)?.auth())?.state
    return state === 'signed-out' || state === 'rejected'
  }

  private async engineResetAt(engine: ExternalEngine): Promise<number | undefined> {
    const windows = (await limitFeed(this.ports, engine)?.limits())?.windows ?? []
    const resets = windows
      .filter((w) => w.usedPercent >= 100 && w.resetsAt !== undefined)
      .map((w) => Date.parse(w.resetsAt ?? ''))
      .filter((at) => !Number.isNaN(at))
    return resets.length > 0 ? Math.max(...resets) : undefined
  }
}
