// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { generateKeyPairSync } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { atomicWriteSync } from '../platform/atomic-write'
import { fromBase64Url, generateKeyPair, keyPairFromSecret, toBase64Url, type KeyPair } from './wire'
import { roomId, signingKeyPair, type SigningKeyPair } from './wire/relay-auth'

export interface PhoneVault {
  available(): boolean
  encrypt(plain: string): string
  decrypt(blob: string): string
}

export interface Keychain {
  isEncryptionAvailable(): boolean
  encryptString(plain: string): Buffer
  decryptString(sealed: Buffer): string
}

export function keychainVault(k: Keychain, platform: NodeJS.Platform = process.platform): PhoneVault {
  return {
    available: () => platform !== 'linux' || k.isEncryptionAvailable(),
    encrypt: (plain) => k.encryptString(plain).toString('base64'),
    decrypt: (blob) => k.decryptString(Buffer.from(blob, 'base64'))
  }
}

export interface VapidKey {
  jwk: { kty: 'EC'; crv: 'P-256'; x: string; y: string; d: string }
  publicKey: string
}

export interface PhoneIdentity {
  ed: SigningKeyPair
  x: KeyPair
  vapid: VapidKey
  room: string
}

interface Stored {
  ed: { publicKey: string; secretKey: string }
  x: string
  vapid: VapidKey['jwk']
}

export class KeysUnreadable extends Error {}

export function loadIdentity(file: string, vault: PhoneVault): PhoneIdentity {
  if (!vault.available()) throw new Error('secure storage is not available')
  if (existsSync(file)) return fromStored(JSON.parse(unseal(vault, readFileSync(file, 'utf8'))) as Stored)
  const ed = signingKeyPair()
  const stored: Stored = {
    ed: { publicKey: toBase64Url(ed.publicKey), secretKey: toBase64Url(ed.secretKey) },
    x: toBase64Url(generateKeyPair().secretKey),
    vapid: newVapidJwk()
  }
  atomicWriteSync(file, vault.encrypt(JSON.stringify(stored)))
  return fromStored(stored)
}

function unseal(vault: PhoneVault, blob: string): string {
  try {
    return vault.decrypt(blob)
  } catch (err) {
    throw new KeysUnreadable(err instanceof Error ? err.message : String(err))
  }
}

function fromStored(s: Stored): PhoneIdentity {
  const ed = { publicKey: fromBase64Url(s.ed.publicKey), secretKey: fromBase64Url(s.ed.secretKey) }
  return { ed, x: keyPairFromSecret(fromBase64Url(s.x)), vapid: vapidOf(s.vapid), room: roomId(ed.publicKey) }
}

function newVapidJwk(): VapidKey['jwk'] {
  const jwk = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey.export({ format: 'jwk' })
  return { kty: 'EC', crv: 'P-256', x: jwk.x!, y: jwk.y!, d: jwk.d! }
}

function vapidOf(jwk: VapidKey['jwk']): VapidKey {
  const raw = new Uint8Array(65)
  raw[0] = 4
  raw.set(fromBase64Url(jwk.x), 1)
  raw.set(fromBase64Url(jwk.y), 33)
  return { jwk, publicKey: toBase64Url(raw) }
}
