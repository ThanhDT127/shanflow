// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
declare const AudioWorkletProcessor: new () => { readonly port: MessagePort }
declare function registerProcessor(name: string, processor: unknown): void

const CHUNK = 4096
const LEVEL_EVERY = 800

class DictationCapture extends AudioWorkletProcessor {
  private chunk = new Float32Array(CHUNK)
  private filled = 0
  private energy = 0
  private measured = 0

  public process(inputs: Float32Array[][]): boolean {
    for (const sample of inputs[0]?.[0] ?? []) {
      this.measure(sample)
      this.chunk[this.filled++] = sample
      if (this.filled < CHUNK) continue
      this.port.postMessage(this.chunk, [this.chunk.buffer])
      this.chunk = new Float32Array(CHUNK)
      this.filled = 0
    }
    return true
  }

  private measure(sample: number): void {
    this.energy += sample * sample
    if (++this.measured < LEVEL_EVERY) return
    this.port.postMessage(Math.sqrt(this.energy / LEVEL_EVERY))
    this.energy = 0
    this.measured = 0
  }
}

registerProcessor('dictation-capture', DictationCapture)
