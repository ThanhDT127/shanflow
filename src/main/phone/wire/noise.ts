// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import Noise, { type KeyPair } from 'noise-handshake'
import Cipher from 'noise-handshake/cipher'
import { generateKeyPair as dhKeyPair } from 'noise-handshake/dh'
import { equalBytes, fromUtf8, utf8 } from './bytes'

export type { KeyPair }

const PROLOGUE = utf8('shanflow-phone-v1')
export const HANDSHAKE_TAG = 'shanflow/1'
export const HANDSHAKE_TIMEOUT_MS = 10_000
export const MAX_PLAINTEXT = 65_535 - 16

const u8 = (b: Uint8Array): Uint8Array =>
  Object.getPrototypeOf(b) === Uint8Array.prototype ? b : new Uint8Array(b.buffer, b.byteOffset, b.byteLength)

const plainPair = (k: KeyPair): KeyPair => ({ publicKey: u8(k.publicKey), secretKey: u8(k.secretKey) })
export const generateKeyPair = (): KeyPair => plainPair(dhKeyPair())
export const keyPairFromSecret = (secretKey: Uint8Array): KeyPair => plainPair(dhKeyPair(Uint8Array.from(secretKey)))

export class HandshakeError extends Error {}


export class SecureSession {
  private readonly tx: Cipher
  private readonly rx: Cipher
  readonly verify: string

  constructor(
    noise: Noise,
    readonly remoteStatic: Uint8Array
  ) {
    this.tx = new Cipher(noise.tx)
    this.rx = new Cipher(noise.rx)
    this.verify = verifyCode(u8(noise.hash))
  }

  encrypt(plaintext: Uint8Array): Uint8Array {
    if (plaintext.byteLength > MAX_PLAINTEXT) throw new Error('plaintext too large for one Noise message')
    return u8(this.tx.encrypt(plaintext))
  }

  decrypt(ciphertext: Uint8Array): Uint8Array {
    return u8(this.rx.decrypt(ciphertext))
  }
}

export function initiate(local: KeyPair, desktopStatic: Uint8Array): {
  message1: Uint8Array
  finish(message2: Uint8Array): SecureSession
} {
  const noise = new Noise('IK', true, local)
  noise.initialise(PROLOGUE, desktopStatic)
  const message1 = u8(noise.send(utf8(HANDSHAKE_TAG)))
  return {
    message1,
    finish(message2) {
      try {
        noise.recv(message2)
      } catch {
        throw new HandshakeError('could not verify the desktop')
      }
      if (!noise.complete) throw new HandshakeError('handshake incomplete')
      return new SecureSession(noise, desktopStatic)
    }
  }
}

export function respond(local: KeyPair, message1: Uint8Array): { message2: Uint8Array; session: SecureSession } {
  const noise = new Noise('IK', false, local)
  noise.initialise(PROLOGUE)
  let payload: Uint8Array
  try {
    payload = noise.recv(message1)
  } catch {
    throw new HandshakeError('message 1 did not decrypt (wrong desktop key?)')
  }
  if (!equalPayload(payload)) throw new HandshakeError('unknown protocol tag')
  const remote = noise.rs
  if (!remote) throw new HandshakeError('no remote static key')
  const remoteStatic = Uint8Array.from(remote)
  const message2 = u8(noise.send())
  if (!noise.complete) throw new HandshakeError('handshake incomplete')
  return { message2, session: new SecureSession(noise, remoteStatic) }
}

function equalPayload(p: Uint8Array): boolean {
  try {
    return fromUtf8(p) === HANDSHAKE_TAG
  } catch {
    return false
  }
}

export const sameKey = equalBytes

export function verifyCode(handshakeHash: Uint8Array): string {
  const n = new DataView(handshakeHash.buffer, handshakeHash.byteOffset, 4).getUint32(0)
  return String(n % 1_000_000).padStart(6, '0')
}
