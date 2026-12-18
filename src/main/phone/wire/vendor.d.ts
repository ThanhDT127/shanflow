// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
declare module 'noise-handshake' {
  export interface KeyPair {
    publicKey: Uint8Array
    secretKey: Uint8Array
  }
  export default class Noise {
    constructor(pattern: 'IK' | 'XX' | 'XK' | 'NN', initiator: boolean, staticKeypair?: KeyPair)
    s: KeyPair
    rs: Uint8Array | null
    tx: Uint8Array
    rx: Uint8Array
    hash: Uint8Array
    complete: boolean
    initialise(prologue: Uint8Array, remoteStatic?: Uint8Array): void
    send(payload?: Uint8Array): Uint8Array
    recv(message: Uint8Array): Uint8Array
  }
}

declare module 'noise-handshake/cipher' {
  export default class Cipher {
    constructor(key: Uint8Array)
    nonce: number
    encrypt(plaintext: Uint8Array, ad?: Uint8Array): Uint8Array
    decrypt(ciphertext: Uint8Array, ad?: Uint8Array): Uint8Array
  }
}

declare module 'noise-handshake/dh' {
  import type { KeyPair } from 'noise-handshake'
  export function generateKeyPair(secretKey?: Uint8Array): KeyPair
}

declare module 'sodium-universal' {
  interface Sodium {
    crypto_hash_sha256_BYTES: number
    crypto_sign_BYTES: number
    crypto_sign_PUBLICKEYBYTES: number
    crypto_sign_SECRETKEYBYTES: number
    crypto_hash_sha256(out: Uint8Array, input: Uint8Array): void
    crypto_sign_keypair(pk: Uint8Array, sk: Uint8Array): void
    crypto_sign_detached(sig: Uint8Array, message: Uint8Array, sk: Uint8Array): void
    crypto_sign_verify_detached(sig: Uint8Array, message: Uint8Array, pk: Uint8Array): boolean
    randombytes_buf(out: Uint8Array): void
  }
  const sodium: Sodium
  export default sodium
}
