// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Chunker, Reassembler } from './chunker'
import { decodeMessage, encodeMessage, type Message } from './messages'
import type { SecureSession } from './noise'

export class SecureLink {
  private readonly chunker = new Chunker()
  private readonly reassembler = new Reassembler()
  private closed = false

  constructor(
    readonly session: SecureSession,
    private readonly sendBytes: (b: Uint8Array) => void,
    private readonly onMessage: (m: Message) => void,
    private readonly onFault: (reason: string) => void
  ) {}

  send(m: Message): void {
    if (this.closed) return
    for (const part of this.chunker.split(encodeMessage(m))) this.sendBytes(this.session.encrypt(part))
  }

  receive(ciphertext: Uint8Array): void {
    if (this.closed) return
    let msg: Message | null
    try {
      const whole = this.reassembler.push(this.session.decrypt(ciphertext))
      if (!whole) return
      msg = decodeMessage(whole)
    } catch (e) {
      this.fault(e instanceof Error ? e.message : 'bad message')
      return
    }
    if (msg) this.onMessage(msg)
  }

  close(): void {
    this.closed = true
  }

  private fault(reason: string): void {
    this.closed = true
    this.onFault(reason)
  }
}
