// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent, DictationLang } from '@shared/protocol'
import { logger } from '../platform/logger'
import type { SpeechModelStore } from './model-store'
import type { WorkerInput, WorkerOutput } from './messages'

export interface DictationWorker {
  post(message: WorkerInput): void
  onMessage(handler: (message: WorkerOutput) => void): void
  onExit(handler: () => void): void
  kill(): void
}

export interface DictationServiceDeps {
  models: Pick<SpeechModelStore, 'model' | 'dir'>
  spawn(): DictationWorker
  emit(event: AgentEvent): void
  count(metric: 'dictation.used'): void
}

const log = logger('dictation')

const IDLE_MS = 5 * 60_000

export class DictationService {
  private worker: DictationWorker | null = null
  private idle: ReturnType<typeof setTimeout> | undefined

  public constructor(private readonly deps: DictationServiceDeps) {}

  public async start(lang: DictationLang): Promise<void> {
    if (this.deps.models.model().state !== 'ready') throw new Error('The speech model is not downloaded.')
    clearTimeout(this.idle)
    this.ensureWorker().post({ type: 'start', lang, dir: this.deps.models.dir() })
    this.deps.count('dictation.used')
  }

  public audio(samples: Float32Array): void {
    this.worker?.post({ type: 'audio', samples })
  }

  public async stop(): Promise<void> {
    if (!this.worker) return this.deps.emit({ type: 'dictation.settled' })
    this.worker.post({ type: 'stop' })
  }

  public cancel(): void {
    this.worker?.post({ type: 'cancel' })
    this.parkIdle()
  }

  public dispose(): void {
    clearTimeout(this.idle)
    this.worker?.kill()
    this.worker = null
  }

  private ensureWorker(): DictationWorker {
    if (this.worker) return this.worker
    const worker = this.deps.spawn()
    worker.onMessage((m) => {
      if (m.type === 'heard') this.deps.emit({ type: 'dictation.text', text: m.text, final: m.final })
      else if (m.type === 'ready') {
        log.info(`speech model ready on ${m.backend}`)
        this.deps.emit({ type: 'dictation.ready' })
      } else if (m.type === 'settled') {
        this.deps.emit({ type: 'dictation.settled' })
        this.parkIdle()
      } else {
        log.warn(`recognizer failed: ${m.reason}`)
        this.dispose()
        this.deps.emit({ type: 'dictation.failed' })
      }
    })
    worker.onExit(() => {
      if (this.worker !== worker) return
      this.worker = null
      this.deps.emit({ type: 'dictation.failed' })
    })
    this.worker = worker
    return worker
  }

  private parkIdle(): void {
    clearTimeout(this.idle)
    this.idle = setTimeout(() => this.dispose(), IDLE_MS)
  }
}
