// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export const RATE = 16_000
export const FRAME = 512

const SPEECH = 0.5
const QUIET = 0.35
const framesIn = (seconds: number): number => Math.ceil((seconds * RATE) / FRAME)
const MIN_SPEECH = framesIn(0.25)
const MIN_SILENCE = framesIn(0.6)
const TAIL = framesIn(0.2)
const MAX_PHRASE = framesIn(20)

export interface Phrase {
  start: number
  length: number
}

const phrase = (from: number, to: number): Phrase => ({ start: from * FRAME, length: (to - from) * FRAME })

export class Phrases {
  private frame = 0
  private from: number | null = null
  private speaking = false
  private quietSince: number | null = null
  private quietest = { at: 0, p: 1 }

  public get speakingFrom(): number | null {
    return this.speaking && this.from !== null ? this.from * FRAME : null
  }

  public feed(probs: ArrayLike<number>): Phrase[] {
    return Array.from(probs, (p) => (this.speaking ? this.inPhrase(p) : this.beforePhrase(p))).filter((x) => x !== null)
  }

  public end(): Phrase[] {
    const to = this.quietSince === null ? this.frame : Math.min(this.quietSince + TAIL, this.frame)
    const last = this.speaking && this.from !== null ? [phrase(this.from, to)] : []
    this.speaking = false
    this.from = null
    return last
  }

  private beforePhrase(p: number): null {
    const at = this.frame++
    this.from = p < SPEECH ? null : (this.from ?? at)
    if (this.from !== null && this.frame - this.from >= MIN_SPEECH) this.open(this.from)
    return null
  }

  private inPhrase(p: number): Phrase | null {
    const at = this.frame++
    const from = this.from ?? at
    if (p >= SPEECH) this.quietSince = null
    else if (p < QUIET) this.quietSince ??= at
    if (this.quietSince !== null) return this.frame - this.quietSince >= MIN_SILENCE ? this.end()[0]! : null
    if (at - from >= MAX_PHRASE / 2 && p <= this.quietest.p) this.quietest = { at, p }
    if (this.frame - from < MAX_PHRASE) return null
    const cut = this.quietest.at
    this.open(cut)
    return phrase(from, cut)
  }

  private open(from: number): void {
    this.from = from
    this.speaking = true
    this.quietSince = null
    this.quietest = { at: from, p: 1 }
  }
}
