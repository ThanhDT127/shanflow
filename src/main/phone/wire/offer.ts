// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { fromBase64Url, fromUtf8, toBase64Url, utf8 } from './bytes'
import { isLang } from './messages'

export interface PairingOffer {
  relay: string
  room: string
  dk: string
  name: string
  code: string
  exp: number
  lang?: string
}

export type OfferResult =
  | { ok: true; offer: PairingOffer }
  | { ok: false; reason: 'bad' }
  | { ok: false; reason: 'expired'; offer: PairingOffer }

const VERSION = '1'
const ROOM = /^[a-z2-7]{32}$/

export function encodeOffer(o: PairingOffer): string {
  return `${VERSION}.${toBase64Url(utf8(JSON.stringify(o)))}`
}

export const pairUrl = (appOrigin: string, o: PairingOffer): string => `${appOrigin}/pair#${encodeOffer(o)}`

export function decodeKey(s: string): Uint8Array | null {
  try {
    const b = fromBase64Url(s)
    return b.byteLength === 32 ? b : null
  } catch {
    return null
  }
}

export function parseOffer(fragment: string, nowS = Math.floor(Date.now() / 1000)): OfferResult {
  const f = fragment.replace(/^#/, '')
  const dot = f.indexOf('.')
  if (dot < 0 || f.slice(0, dot) !== VERSION) return { ok: false, reason: 'bad' }
  let v: Record<string, unknown>
  try {
    v = JSON.parse(fromUtf8(fromBase64Url(f.slice(dot + 1)))) as Record<string, unknown>
  } catch {
    return { ok: false, reason: 'bad' }
  }
  if (!v || typeof v !== 'object') return { ok: false, reason: 'bad' }
  const { relay, room, dk, name, code, exp, lang } = v
  if (
    typeof relay !== 'string' ||
    !isRelay(relay) ||
    typeof room !== 'string' ||
    !ROOM.test(room) ||
    typeof dk !== 'string' ||
    !decodeKey(dk) ||
    typeof code !== 'string' ||
    !decodeKey(code) ||
    typeof name !== 'string' ||
    name.trim() === '' ||
    name.length > 64 ||
    typeof exp !== 'number' ||
    !Number.isInteger(exp)
  )
    return { ok: false, reason: 'bad' }
  const offer: PairingOffer = { relay, room, dk, name: name.trim(), code, exp, ...(isLang(lang) ? { lang } : {}) }
  return exp <= nowS ? { ok: false, reason: 'expired', offer } : { ok: true, offer }
}

function isRelay(s: string): boolean {
  let u: URL
  try {
    u = new URL(s)
  } catch {
    return false
  }
  if (u.pathname !== '/' || u.search || u.hash || u.username || u.password) return false
  if (u.protocol === 'wss:') return true
  return u.protocol === 'ws:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1')
}

export const phoneSocketUrl = (relay: string, room: string): string =>
  `${relay.replace(/\/$/, '')}/v1/rooms/${room}/phone`
export const desktopSocketUrl = (relay: string, room: string): string =>
  `${relay.replace(/\/$/, '')}/v1/rooms/${room}/desktop`
