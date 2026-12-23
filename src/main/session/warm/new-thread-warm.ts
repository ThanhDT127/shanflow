// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { randomUUID } from 'crypto'
import type { ExternalEngine, SessionSetup } from '@shared/protocol'
import { externalEngine, type Ports } from '../../ports'
import { newSessionRecord } from '../new-session-record'
import type { TurnConfigResolver } from '../turn/turn-config'

const ABANDON_MS = 3 * 60_000

type WarmPorts = Pick<Ports, 'projectStore' | 'antigravityEngine' | 'codexEngine' | 'staging'>

const keyOf = (projectId: string, setup: SessionSetup): string => JSON.stringify([setup.engine, projectId, setup.extraDirs ?? []])

const warmable = (setup: SessionSetup | undefined): ExternalEngine | undefined =>
  setup?.engine === 'codex' || setup?.engine === 'antigravity' ? setup.engine : undefined

export class NewThreadWarm {
  private slot: { sessionId: string; key: string; engine: ExternalEngine } | undefined
  private timer: NodeJS.Timeout | undefined

  public constructor(
    private readonly ports: WarmPorts,
    private readonly config: Pick<TurnConfigResolver, 'resolveTurnConfig'>
  ) {}

  public warm(projectId: string, setup: SessionSetup): void {
    const project = this.ports.projectStore.getProject(projectId)
    const engine = warmable(setup)
    const port = engine && externalEngine(this.ports, engine)
    if (!project || !engine || !port?.preWarm) return
    const key = keyOf(projectId, setup)
    if (this.slot && this.slot.key !== key) this.discard()
    const sessionId = this.slot?.sessionId ?? randomUUID()
    this.slot = { sessionId, key, engine }
    clearTimeout(this.timer)
    this.timer = setTimeout(() => this.discard(), ABANDON_MS)
    this.timer.unref?.()
    port.preWarm({ ...this.config.resolveTurnConfig(newSessionRecord(sessionId, project, setup), {}), sessionId })
  }

  public take(projectId: string, setup: SessionSetup | undefined): string | undefined {
    const slot = this.slot
    if (!slot || !setup || slot.key !== keyOf(projectId, setup)) return void this.discard()
    this.slot = undefined
    clearTimeout(this.timer)
    return slot.sessionId
  }

  public discard(): void {
    const slot = this.slot
    if (!slot) return
    this.slot = undefined
    clearTimeout(this.timer)
    externalEngine(this.ports, slot.engine)?.dropSession(slot.sessionId)
    this.ports.staging.sweep(slot.sessionId)
  }
}
