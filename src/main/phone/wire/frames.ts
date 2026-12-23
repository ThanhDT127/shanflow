// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { fromHex, toHex } from './bytes'

export const FrameKind = { DATA: 0, OPEN: 1, CLOSE: 2 } as const
export type FrameKind = (typeof FrameKind)[keyof typeof FrameKind]

export const CONN_ID_BYTES = 16
const HEADER = 1 + CONN_ID_BYTES
export const MAX_FRAME = 64 * 1024 + HEADER

export interface DesktopFrame {
  kind: FrameKind
  connId: string
  payload: Uint8Array
}

export function encodeDesktopFrame(kind: FrameKind, connId: string, payload: Uint8Array = new Uint8Array(0)): Uint8Array {
  const id = fromHex(connId)
  if (id.byteLength !== CONN_ID_BYTES) throw new Error('connId must be 16 bytes')
  const out = new Uint8Array(HEADER + payload.byteLength)
  out[0] = kind
  out.set(id, 1)
  out.set(payload, HEADER)
  return out
}

export function decodeDesktopFrame(b: Uint8Array): DesktopFrame | null {
  if (b.byteLength < HEADER || b.byteLength > MAX_FRAME) return null
  const kind = b[0]
  if (kind !== FrameKind.DATA && kind !== FrameKind.OPEN && kind !== FrameKind.CLOSE) return null
  return { kind, connId: toHex(b.subarray(1, HEADER)), payload: b.subarray(HEADER) }
}

export type PhoneControl = { t: 'host-online' } | { t: 'host-offline' }

export type DesktopControl =
  | { t: 'challenge'; nonce: string }
  | { t: 'auth'; key: string; sig: string }
  | { t: 'ready' }

export function parsePhoneControl(text: string): PhoneControl | null {
  try {
    const v: unknown = JSON.parse(text)
    if (v && typeof v === 'object' && 't' in v && (v.t === 'host-online' || v.t === 'host-offline')) return { t: v.t }
  } catch {
  }
  return null
}

export function parseDesktopControl(text: string): DesktopControl | null {
  try {
    const v = JSON.parse(text) as Record<string, unknown>
    if (v.t === 'challenge' && typeof v.nonce === 'string') return { t: 'challenge', nonce: v.nonce }
    if (v.t === 'auth' && typeof v.key === 'string' && typeof v.sig === 'string') return { t: 'auth', key: v.key, sig: v.sig }
    if (v.t === 'ready') return { t: 'ready' }
  } catch {
  }
  return null
}

export const CloseCode = {
  DROPPED: 4001,
  LIMIT: 4002,
  REPLACED: 4003
} as const
