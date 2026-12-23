// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { DictationLang } from '@shared/protocol'
import type { Engine } from './engine'
import { Phrases, RATE, type Phrase } from './phrases'

export interface Heard {
  text: string
  final: boolean
}

export interface TranscriberEvents {
  heard(words: Heard): void
  failed(err: unknown): void
}

const KEEP = RATE * 30
const PREROLL = RATE
const LIVE_EVERY = RATE * 0.6

class Tape {
  private data = new Float32Array(0)
  private first = 0

  public get end(): number {
    return this.first + this.data.length
  }

  public append(samples: Float32Array): void {
    const drop = Math.max(0, this.data.length + samples.length - KEEP)
    const next = new Float32Array(this.data.length - drop + samples.length)
    next.set(this.data.subarray(drop))
    next.set(samples, this.data.length - drop)
    this.data = next
    this.first += drop
  }

  public slice(from: number, to: number): Float32Array {
    return this.data.slice(Math.max(0, from - this.first), Math.max(0, to - this.first))
  }
}

export class Transcriber {
  private readonly tape = new Tape()
  private readonly phrases = new Phrases()
  private hearing: Promise<void>
  private reading = Promise.resolve()
  private unread = 0
  private spoken = 0
  private sinceRead = 0
  private over = false

  public constructor(
    private readonly engine: Promise<Engine>,
    private readonly lang: DictationLang,
    private readonly on: TranscriberEvents
  ) {
    this.hearing = this.after(Promise.resolve(), async () => (await engine).vad.reset())
  }

  public accept(samples: Float32Array): void {
    this.hearing = this.after(this.hearing, () => this.hear(samples))
  }

  public async finish(): Promise<void> {
    await this.after(this.hearing, async () => {
      const probs = await (await this.engine).vad.flush()
      this.settle([...this.phrases.feed(probs), ...this.phrases.end()])
    })
    await this.reading
  }

  public cancel(): void {
    this.over = true
  }

  private after(before: Promise<void>, step: () => Promise<void>): Promise<void> {
    return before
      .then(() => (this.over ? undefined : step()))
      .catch((err: unknown) => {
        if (this.over) return
        this.over = true
        this.on.failed(err)
      })
  }

  private async hear(samples: Float32Array): Promise<void> {
    this.tape.append(samples)
    this.settle(this.phrases.feed(await (await this.engine).vad.feed(samples)))
    const from = this.phrases.speakingFrom
    if (from === null) return
    this.sinceRead += samples.length
    if (this.sinceRead < LIVE_EVERY || this.unread > 0) return
    this.sinceRead = 0
    this.read(this.tape.slice(this.withPreroll(from), this.tape.end), false)
  }

  private settle(phrases: Phrase[]): void {
    for (const { start, length } of phrases) {
      const samples = this.tape.slice(this.withPreroll(start), start + length)
      this.spoken = start + length
      this.sinceRead = 0
      this.read(samples, true)
    }
  }

  private withPreroll(start: number): number {
    return Math.max(this.spoken, start - PREROLL)
  }

  private read(samples: Float32Array, final: boolean): void {
    this.unread++
    this.reading = this.after(this.reading, async () => {
      const text = await (await this.engine).read(samples, this.lang)
      if (!this.over) this.on.heard({ text, final })
    }).finally(() => void this.unread--)
  }
}
