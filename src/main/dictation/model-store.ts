// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { mkdir, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { DictationModel } from '@shared/protocol'
import { fetchVerified, renameRetrying, type FetchLike } from '../platform/verified-download'

export interface SpeechPart {
  path: string
  url: string
  bytes: number
  sha256: string
}

export interface SpeechModelPin {
  id: string
  parts: SpeechPart[]
}

export interface SpeechModelStoreOptions {
  root: string
  pin: SpeechModelPin
  fetch: FetchLike
  supported: boolean
}

const STALL_MS = 30_000

interface Download {
  result: Promise<DictationModel>
  stop: AbortController
}

export class SpeechModelStore {
  private readonly bytes: number
  private running: Download | null = null
  private cleared: Promise<unknown> = Promise.resolve()

  public constructor(private readonly opts: SpeechModelStoreOptions) {
    this.bytes = opts.pin.parts.reduce((n, p) => n + p.bytes, 0)
  }

  public dir(): string {
    return join(this.opts.root, this.opts.pin.id)
  }

  public model(): DictationModel {
    if (!this.opts.supported) return { state: 'unsupported' }
    return { state: existsSync(this.dir()) ? 'ready' : 'absent', bytes: this.bytes }
  }

  public download(onModel: (m: DictationModel) => void): Promise<DictationModel> {
    if (this.model().state !== 'absent') return Promise.resolve(this.model())
    this.running ??= this.begin(onModel)
    return this.running.result
  }

  public async cancelDownload(): Promise<DictationModel> {
    const { running } = this
    this.running = null
    running?.stop.abort()
    await running?.result
    return this.model()
  }

  public async remove(): Promise<DictationModel> {
    await rm(this.dir(), { recursive: true, force: true })
    return this.model()
  }

  private begin(onModel: (m: DictationModel) => void): Download {
    const stop = new AbortController()
    const result = this.cleared.then(() => this.fetchAll(onModel, stop.signal))
    const download = { result, stop }
    this.cleared = result.then(() => {
      if (this.running === download) this.running = null
    })
    return download
  }

  private async fetchAll(onModel: (m: DictationModel) => void, signal: AbortSignal): Promise<DictationModel> {
    const progress = (received: number): void => {
      if (!signal.aborted) onModel({ state: 'downloading', bytes: this.bytes, received })
    }
    const partial = `${this.dir()}.partial`
    let done = 0
    try {
      await rm(partial, { recursive: true, force: true })
      progress(0)
      for (const part of this.opts.pin.parts) {
        const to = join(partial, part.path)
        await mkdir(dirname(to), { recursive: true })
        const file = { url: part.url, bytes: part.bytes, digest: { algo: 'sha256' as const, encoding: 'hex' as const, value: part.sha256 } }
        await fetchVerified(file, to, {
          fetch: this.opts.fetch,
          signal,
          stallMs: STALL_MS,
          onBytes: (n) => progress(done + n)
        })
        done += part.bytes
      }
      signal.throwIfAborted()
      await renameRetrying(partial, this.dir())
      return this.model()
    } catch {
      await rm(partial, { recursive: true, force: true })
      return signal.aborted ? this.model() : { state: 'failed', bytes: this.bytes }
    }
  }
}
