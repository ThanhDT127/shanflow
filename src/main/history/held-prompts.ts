// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { TranscriptFrame } from './transcript-frame'

export class HeldPrompts {
  private readonly queued: boolean[] = []
  private dequeued = false

  public onQueue(obj: TranscriptFrame): void {
    if (obj.operation === 'enqueue') this.queued.push(false)
    else if (obj.operation === 'dequeue') this.dequeued = this.queued.shift() ?? false
    else if (obj.operation === 'remove') this.queued.shift()
  }

  public onReply(): void {
    this.queued.fill(true)
  }

  public take(): boolean {
    const held = this.dequeued
    this.dequeued = false
    return held
  }
}
