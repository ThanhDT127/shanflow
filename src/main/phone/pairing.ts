// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PhonePairing } from '@shared/protocol'
import { equalBytes, fromBase64Url, type ErrCode } from './wire'
import { randomBytes } from './wire/relay-auth'

export const PAIR_WINDOW_MS = 10 * 60_000

export interface PairClaim {
  connId: string
  name: string
  verify: string
}

interface Window {
  code: Uint8Array
  expiresAt: number
  claim: PairClaim | null
}

export type PairCheck = { ok: true } | { ok: false; code: Extract<ErrCode, 'code-wrong' | 'code-expired' | 'code-used' | 'pair-closed'> }

export class PairingWindow {
  private open: Window | null = null
  private ended: PhonePairing | null = null

  public constructor(private readonly now: () => number = Date.now) {}

  public start(): { code: Uint8Array; expiresAt: number } {
    const w: Window = { code: randomBytes(32), expiresAt: this.now() + PAIR_WINDOW_MS, claim: null }
    this.open = w
    this.ended = null
    return { code: w.code, expiresAt: w.expiresAt }
  }

  public cancel(): PairClaim | null {
    const claim = this.open?.claim ?? null
    this.open = null
    this.ended = null
    return claim
  }

  public accepting(): boolean {
    this.lapse()
    return !!this.open && this.open.claim === null
  }

  public pendingClaim(): PairClaim | null {
    return this.open?.claim ?? null
  }

  public claim(c: PairClaim): void {
    if (this.open) this.open.claim = c
  }

  public check(code: unknown): PairCheck {
    this.lapse()
    const w = this.open
    if (!w) return { ok: false, code: this.ended?.state === 'expired' ? 'code-expired' : 'pair-closed' }
    if (w.claim !== null) return { ok: false, code: 'code-used' }
    return equalBytes(decode(code), w.code) ? { ok: true } : { ok: false, code: 'code-wrong' }
  }

  public paired(name: string): void {
    this.open = null
    this.ended = { state: 'paired', name }
  }

  public view(): { state: 'open'; expiresAt: number } | PhonePairing | null {
    this.lapse()
    const claim = this.open?.claim
    if (claim) return { state: 'pending', name: claim.name, verify: claim.verify, expiresAt: this.open!.expiresAt }
    if (this.open) return { state: 'open', expiresAt: this.open.expiresAt }
    return this.ended
  }

  public lapse(): PairClaim | null {
    if (!this.open || this.now() <= this.open.expiresAt) return null
    const claim = this.open.claim
    this.open = null
    this.ended = { state: 'expired' }
    return claim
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
