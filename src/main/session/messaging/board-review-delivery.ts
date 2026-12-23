// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { randomUUID } from 'crypto'
import type { BoardReviewNote } from '@shared/protocol'
import type { UnifiedQueue } from './message-queue'
import type { MessageDelivery } from './message-delivery'
import type { PeerLoopGuard } from './peer-loop-guard'

export interface BoardReviewSend {
  readonly words: string
  readonly note: BoardReviewNote
}

export interface BoardReviewDeliveryDeps {
  queue: UnifiedQueue
  delivery: MessageDelivery
  loop: PeerLoopGuard
  busy: (sessionId: string) => boolean
}

const BOARD_FROM = { title: 'Board', project: '' }

export class BoardReviewDelivery {
  public constructor(private readonly deps: BoardReviewDeliveryDeps) {}

  public deliver(targetId: string, send: BoardReviewSend): void {
    const reviewerId = send.note.by.kind === 'session' ? send.note.by.sessionId : ''
    const message = {
      from: BOARD_FROM,
      fromId: reviewerId,
      sendId: randomUUID(),
      text: send.words,
      hopsSinceUser: reviewerId ? this.deps.loop.outboundHops(reviewerId) : 0,
      board: send.note
    }
    if (this.deps.busy(targetId)) this.deps.queue.enqueueInbound(targetId, message)
    else this.deps.delivery.inject(targetId, message)
  }
}
