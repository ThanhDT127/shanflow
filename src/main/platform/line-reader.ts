// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { EventEmitter } from 'node:events'
import type { Readable } from 'node:stream'
import { StringDecoder } from 'node:string_decoder'

const HEAD = 200
const MAX_LINE_CHARS = 256 * 1024 * 1024

interface LineEvents {
  line: [line: string]
  oversized: [head: string]
  close: []
}

export class LineReader extends EventEmitter<LineEvents> {
  private readonly decoder = new StringDecoder('utf8')
  private parts: string[] = []
  private length = 0
  private closed = false

  public constructor(
    private readonly input: Readable,
    private readonly maxLine = MAX_LINE_CHARS
  ) {
    super()
    input.on('data', this.onData)
    input.once('end', this.onEnd)
  }

  public close(): void {
    this.closed = true
    this.parts = []
    this.input.off('data', this.onData)
    this.input.off('end', this.onEnd)
    this.input.pause()
  }

  private readonly onData = (chunk: Buffer | string): void => {
    const text = typeof chunk === 'string' ? chunk : this.decoder.write(chunk)
    let from = 0
    for (let end = text.indexOf('\n'); end !== -1 && !this.closed; end = text.indexOf('\n', from)) {
      this.add(text.slice(from, end))
      this.endLine()
      from = end + 1
    }
    if (from < text.length && !this.closed) this.add(text.slice(from))
  }

  private readonly onEnd = (): void => {
    this.add(this.decoder.end())
    if (this.length > 0) this.endLine()
    this.emit('close')
  }

  private add(piece: string): void {
    const fitted = this.length <= this.maxLine
    this.length += piece.length
    if (!fitted) return
    this.parts.push(piece)
    if (this.length <= this.maxLine) return
    const head = this.head()
    this.parts = []
    this.emit('oversized', head)
  }

  private endLine(): void {
    const line = this.length <= this.maxLine ? this.parts.join('') : undefined
    this.parts = []
    this.length = 0
    if (line !== undefined) this.emit('line', line.endsWith('\r') ? line.slice(0, -1) : line)
  }

  private head(): string {
    let head = ''
    for (const part of this.parts) {
      head += part.slice(0, HEAD - head.length)
      if (head.length === HEAD) break
    }
    return head
  }
}
