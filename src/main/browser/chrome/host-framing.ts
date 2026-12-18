// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
const MAX_FRAME = 64 * 1024 * 1024

export function frame(msg: unknown): Buffer {
  const body = Buffer.from(JSON.stringify(msg), 'utf8')
  const head = Buffer.alloc(4)
  head.writeUInt32LE(body.length, 0)
  return Buffer.concat([head, body])
}

export class FrameReader {
  private buf: Buffer = Buffer.alloc(0)

  public push(chunk: Buffer): unknown[] {
    this.buf = this.buf.length === 0 ? chunk : Buffer.concat([this.buf, chunk])
    const out: unknown[] = []
    while (this.buf.length >= 4) {
      const len = this.buf.readUInt32LE(0)
      if (len > MAX_FRAME) throw new Error(`frame of ${len} bytes`)
      if (this.buf.length < 4 + len) break
      out.push(parseJson(this.buf.subarray(4, 4 + len).toString('utf8')))
      this.buf = this.buf.subarray(4 + len)
    }
    return out
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}
