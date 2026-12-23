// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { logger } from '../../platform/logger'
import type { SpawnedAgy } from './process'
import { runAgyCommand } from './usage'

export const AGY_UPDATE_ARGV: readonly string[] = ['update']

const UPDATE_TIMEOUT_MS = 10 * 60_000
const UPDATE_IDLE_MS = 60_000

export type AgyUpdateOutcome = 'updated' | 'current' | 'failed'

const log = logger('antigravity/update')

export interface AgyUpdaterDeps {
  spawn(argv: string[]): SpawnedAgy
  timeoutMs?: number | undefined
  idleMs?: number | undefined
  updated?: (() => void) | undefined
}

export class AgyUpdater {
  private last: Promise<AgyUpdateOutcome> | undefined
  private outcome: AgyUpdateOutcome | undefined
  private wanted = false
  private live = 0
  private timer: NodeJS.Timeout | undefined

  public constructor(private readonly deps: AgyUpdaterDeps) {}

  public update(): Promise<AgyUpdateOutcome> {
    if (this.last && this.outcome !== 'failed') return this.last
    this.outcome = undefined
    const run = this.run().then((outcome) => (this.outcome = outcome))
    this.last = run
    return run
  }

  public want(): void {
    this.wanted = true
    this.whenIdle()
  }

  public track(agy: SpawnedAgy): SpawnedAgy {
    this.live++
    clearTimeout(this.timer)
    void agy.exited.then(() => {
      this.live--
      this.whenIdle()
    })
    return agy
  }

  public dispose(): void {
    clearTimeout(this.timer)
    this.wanted = false
  }

  private whenIdle(): void {
    if (!this.wanted || this.live > 0) return
    clearTimeout(this.timer)
    this.timer = setTimeout(() => void this.updateWhenWanted(), this.deps.idleMs ?? UPDATE_IDLE_MS)
    this.timer.unref?.()
  }

  private async updateWhenWanted(): Promise<void> {
    this.wanted = false
    if (this.outcome === 'current' || this.outcome === 'updated') return
    if ((await this.update()) === 'updated') this.deps.updated?.()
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
