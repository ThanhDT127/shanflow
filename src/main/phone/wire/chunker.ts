// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { MAX_PLAINTEXT } from './noise'

export const CHUNK_BYTES = 60 * 1024
const CHUNK = 0x01
const HEAD = 9
export const MAX_MESSAGE_BYTES = 16 * 1024 * 1024

export class ChunkError extends Error {}

export class Chunker {
  private next = 1

  split(json: Uint8Array): Uint8Array[] {
    if (json.byteLength <= MAX_PLAINTEXT) return [json]
    if (json.byteLength > MAX_MESSAGE_BYTES) throw new ChunkError('message too large')
    const n = Math.ceil(json.byteLength / CHUNK_BYTES)
    const id = this.next
    this.next = (this.next % 0xffffffff) + 1
    const out: Uint8Array[] = []
    for (let i = 0; i < n; i++) {
      const body = json.subarray(i * CHUNK_BYTES, (i + 1) * CHUNK_BYTES)
      const part = new Uint8Array(HEAD + body.byteLength)
      const v = new DataView(part.buffer)
      part[0] = CHUNK
      v.setUint32(1, id)
      v.setUint16(5, i)
      v.setUint16(7, n)
      part.set(body, HEAD)
      out.push(part)
    }
    return out
  }
}

export class Reassembler {
  private open: { id: number; n: number; parts: Uint8Array[]; bytes: number } | null = null

  push(plain: Uint8Array): Uint8Array | null {
    if (plain[0] !== CHUNK) {
      if (this.open) throw new ChunkError('whole message inside a chunked one')
      return plain
    }
    if (plain.byteLength <= HEAD) throw new ChunkError('empty chunk')
    const v = new DataView(plain.buffer, plain.byteOffset, plain.byteLength)
    const id = v.getUint32(1)
    const i = v.getUint16(5)
    const n = v.getUint16(7)
    if (n < 2 || i >= n) throw new ChunkError('bad chunk index')
    if (!this.open) {
      if (i !== 0) throw new ChunkError('chunk out of order')
      this.open = { id, n, parts: [], bytes: 0 }
    }
    const o = this.open
    if (o.id !== id || o.n !== n || o.parts.length !== i) throw new ChunkError('chunk out of order')
    o.parts.push(plain.slice(HEAD))
    o.bytes += plain.byteLength - HEAD
    if (o.bytes > MAX_MESSAGE_BYTES) throw new ChunkError('message too large')
    if (o.parts.length < n) return null
    this.open = null
    const out = new Uint8Array(o.bytes)
    let at = 0
    for (const p of o.parts) {
      out.set(p, at)
      at += p.byteLength
    }
    return out
  }
}
