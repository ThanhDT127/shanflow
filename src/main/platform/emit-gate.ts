// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent } from '@shared/protocol'

export interface NavigationDetails {
  isMainFrame: boolean
  isSameDocument: boolean
}

export function isRendererReload(nav: NavigationDetails): boolean {
  return nav.isMainFrame && !nav.isSameDocument
}

const MAX_PENDING = 1000
const WARN_EVERY = 100

export class EmitGate {
  private ready = false
  private windowless = false
  private full = false
  private pending: AgentEvent[] = []

  public constructor(
    private readonly send: (event: AgentEvent) => void,
    private readonly warn: (message: string) => void = () => {}
  ) {}

  public emit(event: AgentEvent): void {
    if (this.ready) return this.send(event)
    if (this.windowless) return
    if (this.pending.length === MAX_PENDING) {
      this.pending.shift()
      if (!this.full) this.warn(`emit gate closed: ${MAX_PENDING} events buffered, dropping the oldest from now on`)
      this.full = true
    }
    this.pending.push(event)
    if (!this.full && this.pending.length % WARN_EVERY === 0) {
      this.warn(`emit gate closed: ${this.pending.length} events buffered awaiting rendererReady`)
    }
  }

  public markReady(first: readonly AgentEvent[] = []): void {
    this.ready = true
    this.full = false
    const buffered = new Set(this.pending)
    const backlog = [...first.filter((e) => !buffered.has(e)), ...this.pending]
    this.pending = []
    for (const event of backlog) this.send(event)
  }

  public suspend(): void {
    this.ready = false
  }

  public reset(): void {
    this.ready = false
    this.windowless = false
    this.full = false
    this.pending = []
  }

  public close(): void {
    this.reset()
    this.windowless = true
  }
}
