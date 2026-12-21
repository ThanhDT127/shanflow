// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { CHECK_IN_AFTER, type SendCheckIn } from '@shared/protocol'

export const MAX_SENDS_PER_TARGET_PER_TURN = 5

export class PeerLoopGuard {
  private readonly hops = new Map<string, number>()
  private readonly turnSends = new Map<string, Map<string, number>>()

  public constructor(private readonly setLimit: () => number | undefined = () => undefined) {}

  private limit(): number {
    return this.setLimit() ?? CHECK_IN_AFTER.default
  }

  public outboundHops(from: string): number {
    return (this.hops.get(from) ?? 0) + 1
  }

  public checkIn(from: string, target: string): SendCheckIn | undefined {
    const hops = this.outboundHops(from)
    if (hops >= this.limit()) return { reason: 'loop', count: hops }
    const sends = (this.turnSends.get(from)?.get(target) ?? 0) + 1
    if (sends > MAX_SENDS_PER_TARGET_PER_TURN && (sends - 1) % MAX_SENDS_PER_TARGET_PER_TURN === 0)
      return { reason: 'burst', count: sends }
    return undefined
  }

  public recordSend(from: string, target: string): void {
    const sends = this.turnSends.get(from) ?? new Map<string, number>()
    sends.set(target, (sends.get(target) ?? 0) + 1)
    this.turnSends.set(from, sends)
  }

  public onSendApproved(from: string): void {
    this.hops.delete(from)
  }

  public onUserPrompt(sessionId: string): void {
    this.hops.delete(sessionId)
    this.turnSends.delete(sessionId)
  }

  public onPeerDelivered(recipient: string, hops: number, steered: boolean): void {
    this.hops.set(recipient, steered ? Math.max(this.hops.get(recipient) ?? 0, hops) : hops)
  }

  public onTurnEnded(sessionId: string): void {
    this.turnSends.delete(sessionId)
  }

  public dropSession(sessionId: string): void {
    this.hops.delete(sessionId)
    this.turnSends.delete(sessionId)
  }

  public hint(hops: number): string | undefined {
    if (hops < Math.floor(this.limit() * 0.6)) return undefined
    return (
      `(${hops} messages in a row between sessions without a user in between. Tip: related points ` +
      "usually fit in one message, and a reply that only acknowledges isn't needed.)"
    )
  }
}
