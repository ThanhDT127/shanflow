// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PhonePairing } from '@shared/protocol'
import type { PhoneIdentity } from './identity'
import { equalBytes, fromBase64Url, pairUrl, toBase64Url, type ErrCode, type PairingOffer } from './wire'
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

  public isOpen(): boolean {
    return !!this.open && !this.overdue()
  }

  public overdue(): boolean {
    return !!this.open && this.now() > this.open.expiresAt
  }

  public accepting(): boolean {
    return this.isOpen() && !this.pendingClaim()
  }

  public pendingClaim(): PairClaim | null {
    return this.open?.claim ?? null
  }

  public claim(c: PairClaim): void {
    if (this.open) this.open.claim = c
  }

  public check(code: unknown): PairCheck {
    if (this.view()?.state === 'expired') return { ok: false, code: 'code-expired' }
    const w = this.open
    if (!w) return { ok: false, code: 'pair-closed' }
    if (w.claim !== null) return { ok: false, code: 'code-used' }
    return equalBytes(decode(code), w.code) ? { ok: true } : { ok: false, code: 'code-wrong' }
  }

  public paired(name: string): void {
    this.open = null
    this.ended = { state: 'paired', name }
  }

  public view(): { state: 'open'; expiresAt: number } | PhonePairing | null {
    if (this.overdue()) return { state: 'expired' }
    const claim = this.open?.claim
    if (claim) return { state: 'pending', name: claim.name, verify: claim.verify, expiresAt: this.open!.expiresAt }
    if (this.open) return { state: 'open', expiresAt: this.open.expiresAt }
    return this.ended
  }

  public lapse(): PairClaim | null {
    if (!this.overdue()) return null
    const claim = this.pendingClaim()
    this.open = null
    this.ended = { state: 'expired' }
    return claim
  }
}

export function pairingLink(
  appOrigin: string,
  id: PhoneIdentity,
  open: { code: Uint8Array; expiresAt: number },
  host: Pick<PairingOffer, 'relay' | 'name' | 'lang'>
): string {
  return pairUrl(appOrigin, {
    ...host,
    room: id.room,
    dk: toBase64Url(id.x.publicKey),
    code: toBase64Url(open.code),
    exp: Math.floor(open.expiresAt / 1000)
  })
}

function decode(code: unknown): Uint8Array {
  if (typeof code !== 'string') return new Uint8Array(0)
  try {
    return fromBase64Url(code)
  } catch {
    return new Uint8Array(0)
  }
}
