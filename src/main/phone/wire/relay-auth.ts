// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import sodium from 'sodium-universal'
import { concat, toBase32, utf8 } from './bytes'

const DOMAIN = utf8('shanflow-relay-v1')

export interface SigningKeyPair {
  publicKey: Uint8Array
  secretKey: Uint8Array
}

export function signingKeyPair(): SigningKeyPair {
  const publicKey = new Uint8Array(sodium.crypto_sign_PUBLICKEYBYTES)
  const secretKey = new Uint8Array(sodium.crypto_sign_SECRETKEYBYTES)
  sodium.crypto_sign_keypair(publicKey, secretKey)
  return { publicKey, secretKey }
}

export function roomId(ed25519Public: Uint8Array): string {
  const h = new Uint8Array(sodium.crypto_hash_sha256_BYTES)
  sodium.crypto_hash_sha256(h, ed25519Public)
  return toBase32(h.subarray(0, 20))
}

const transcript = (room: string, challenge: Uint8Array): Uint8Array => concat(DOMAIN, utf8(room), challenge)

export function signJoin(secretKey: Uint8Array, room: string, challenge: Uint8Array): Uint8Array {
  const sig = new Uint8Array(sodium.crypto_sign_BYTES)
  sodium.crypto_sign_detached(sig, transcript(room, challenge), secretKey)
  return sig
}

export function verifyJoin(publicKey: Uint8Array, room: string, challenge: Uint8Array, sig: Uint8Array): boolean {
  if (publicKey.byteLength !== sodium.crypto_sign_PUBLICKEYBYTES || sig.byteLength !== sodium.crypto_sign_BYTES)
    return false
  if (roomId(publicKey) !== room) return false
  return sodium.crypto_sign_verify_detached(sig, transcript(room, challenge), publicKey)
}

export function randomBytes(n: number): Uint8Array {
  const b = new Uint8Array(n)
  sodium.randombytes_buf(b)
  return b
}
