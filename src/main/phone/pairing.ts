// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PhonePairing } from '@shared/protocol'
import { equalBytes, fromBase64Url, type ErrCode } from './wire'
import { randomBytes } from './wire/relay-auth'

export const PAIR_WINDOW_MS = 10 * 60_000

interface Window {
  code: Uint8Array
  expiresAt: number
  usedBy: string | null
}

export type PairCheck = { ok: true } | { ok: false; code: Extract<ErrCode, 'code-wrong' | 'code-expired' | 'code-used' | 'pair-closed'> }

export class PairingWindow {
  private open: Window | null = null
  private ended: PhonePairing | null = null

  public constructor(private readonly now: () => number = Date.now) {}

  public start(): { code: Uint8Array; expiresAt: number } {
    const w: Window = { code: randomBytes(32), expiresAt: this.now() + PAIR_WINDOW_MS, usedBy: null }
    this.open = w
    this.ended = null
    return { code: w.code, expiresAt: w.expiresAt }
  }

  public cancel(): void {
    this.open = null
    this.ended = null
  }

  public accepting(): boolean {
    this.lapse()
    return !!this.open && this.open.usedBy === null
  }

  public check(code: unknown): PairCheck {
    this.lapse()
    const w = this.open
    if (!w) return { ok: false, code: this.ended?.state === 'expired' ? 'code-expired' : 'pair-closed' }
    if (w.usedBy !== null) return { ok: false, code: 'code-used' }
    return equalBytes(decode(code), w.code) ? { ok: true } : { ok: false, code: 'code-wrong' }
  }

  public paired(name: string): void {
    if (this.open) this.open.usedBy = name
    this.ended = { state: 'paired', name }
  }

  public view(): { state: 'open'; expiresAt: number } | PhonePairing | null {
    this.lapse()
    if (this.open && this.open.usedBy === null) return { state: 'open', expiresAt: this.open.expiresAt }
    return this.ended
  }

  private lapse(): void {
    if (!this.open || this.now() <= this.open.expiresAt) return
    const used = this.open.usedBy !== null
    this.open = null
    if (!used) this.ended = { state: 'expired' }
  }
}

function decode(code: unknown): Uint8Array {
  if (typeof code !== 'string') return new Uint8Array(0)
  try {
    return fromBase64Url(code)
  } catch {
    return new Uint8Array(0)
  }
}
