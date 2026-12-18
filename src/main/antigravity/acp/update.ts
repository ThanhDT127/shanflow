// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { logger } from '../../platform/logger'
import type { SpawnedAgy } from './process'
import { runAgyCommand } from './usage'

export const AGY_UPDATE_ARGV: readonly string[] = ['update']

const UPDATE_TIMEOUT_MS = 10 * 60_000

export type AgyUpdateOutcome = 'updated' | 'current' | 'failed'

const log = logger('antigravity/update')

export interface AgyUpdaterDeps {
  spawn(argv: string[]): SpawnedAgy
  timeoutMs?: number | undefined
}

export class AgyUpdater {
  private last: Promise<AgyUpdateOutcome> | undefined
  private outcome: AgyUpdateOutcome | undefined

  public constructor(private readonly deps: AgyUpdaterDeps) {}

  public update(): Promise<AgyUpdateOutcome> {
    if (this.last && this.outcome !== 'failed') return this.last
    this.outcome = undefined
    const run = this.run().then((outcome) => (this.outcome = outcome))
    this.last = run
    return run
  }

  private async run(): Promise<AgyUpdateOutcome> {
    try {
      const { code, stdout } = await runAgyCommand(this.deps.spawn([...AGY_UPDATE_ARGV]), this.deps.timeoutMs ?? UPDATE_TIMEOUT_MS)
      const outcome = code !== 0 ? 'failed' : /already on the latest/i.test(stdout) ? 'current' : 'updated'
      log[outcome === 'failed' ? 'warn' : 'info'](`agy update: ${outcome} (exit ${code})`, stdout.trim().slice(-500))
      return outcome
    } catch (err) {
      log.warn(`agy update failed: ${err instanceof Error ? err.message : String(err)}`)
      return 'failed'
    }
  }
}
