// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createECDH, createCipheriv, createPrivateKey, hkdfSync, randomBytes, sign } from 'node:crypto'
import type { VapidKey } from '../identity'
import { fromBase64Url, toBase64Url, utf8, type PushSubscriptionData } from '../wire'

const RECORD_SIZE = 4096
const TTL_S = 24 * 3600
const JWT_LIFE_S = 12 * 3600
const VAPID_SUBJECT = 'https://shanflow.dev'

export type PushOutcome = 'sent' | 'gone' | 'failed'

const hkdf = (ikm: Uint8Array, salt: Uint8Array, info: Uint8Array, len: number): Buffer =>
  Buffer.from(hkdfSync('sha256', ikm, salt, info, len))

export function encryptPush(payload: Uint8Array, sub: PushSubscriptionData, salt: Uint8Array = randomBytes(16)): Buffer {
  const uaPublic = fromBase64Url(sub.keys.p256dh)
  const auth = fromBase64Url(sub.keys.auth)
  const ecdh = createECDH('prime256v1')
  const asPublic = ecdh.generateKeys()
  const secret = ecdh.computeSecret(uaPublic)
  const ikm = hkdf(secret, auth, Buffer.concat([utf8('WebPush: info\0'), uaPublic, asPublic]), 32)
  const cek = hkdf(ikm, salt, utf8('Content-Encoding: aes128gcm\0'), 16)
  const nonce = hkdf(ikm, salt, utf8('Content-Encoding: nonce\0'), 12)
  const cipher = createCipheriv('aes-128-gcm', cek, nonce)
  const body = Buffer.concat([cipher.update(Buffer.concat([payload, Buffer.from([2])])), cipher.final(), cipher.getAuthTag()])
  const head = Buffer.alloc(21)
  Buffer.from(salt).copy(head, 0)
  head.writeUInt32BE(RECORD_SIZE, 16)
  head[20] = asPublic.length
  return Buffer.concat([head, asPublic, body])
}

export function vapidAuthorization(endpoint: string, key: VapidKey, nowS = Math.floor(Date.now() / 1000)): string {
  const enc = (v: object): string => toBase64Url(utf8(JSON.stringify(v)))
  const unsigned = `${enc({ typ: 'JWT', alg: 'ES256' })}.${enc({ aud: new URL(endpoint).origin, exp: nowS + JWT_LIFE_S, sub: VAPID_SUBJECT })}`
  const sig = sign('sha256', utf8(unsigned), { key: createPrivateKey({ key: key.jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' })
  return `vapid t=${unsigned}.${toBase64Url(sig)}, k=${key.publicKey}`
}

export type PushFetch = (
  url: string,
  init: { method: 'POST'; redirect: 'error'; headers: Record<string, string>; body: Uint8Array<ArrayBuffer> }
) => Promise<{ status: number }>

const PUSH_HOSTS = ['fcm.googleapis.com', 'updates.push.services.mozilla.com']
const PUSH_HOST_SUFFIXES = ['.push.apple.com', '.notify.windows.com']

export function isPushEndpoint(endpoint: string): boolean {
  let u: URL
  try {
    u = new URL(endpoint)
  } catch {
    return false
  }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return false
  return PUSH_HOSTS.includes(u.hostname) || PUSH_HOST_SUFFIXES.some((s) => u.hostname.endsWith(s))
}

export async function sendPush(sub: PushSubscriptionData, payload: object, key: VapidKey, post: PushFetch): Promise<PushOutcome> {
  try {
    if (!isPushEndpoint(sub.endpoint)) return 'failed'
    const res = await post(sub.endpoint, {
      method: 'POST',
      redirect: 'error',
      headers: {
        Authorization: vapidAuthorization(sub.endpoint, key),
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        TTL: String(TTL_S),
        Urgency: 'high'
      },
      body: new Uint8Array(encryptPush(utf8(JSON.stringify(payload)), sub))
    })
    if (res.status === 404 || res.status === 410) return 'gone'
    return res.status >= 200 && res.status < 300 ? 'sent' : 'failed'
  } catch {
    return 'failed'
  }
}
