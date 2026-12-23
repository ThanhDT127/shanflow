// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent } from '@shared/protocol'
import type { DeviceRecord } from './devices'
import { ChunkError, type Message, type SecureLink } from './wire'

export const LIST_EVENTS: ReadonlySet<AgentEvent['type']> = new Set<AgentEvent['type']>(['status', 'presence', 'sessions.refreshed', 'project.scanned'])
const STREAM_EVENTS = new Set<AgentEvent['type']>(['assistant.delta', 'thinking.delta', 'output.delta', 'tokens', 'thinking.tokens'])
export const BACKPRESSURE_BYTES = 1024 * 1024
const DRAIN_CHECK_MS = 200

export interface ChannelOut {
  buffered(): number
  coalesceMs: number
}

export class PhoneChannel {
  public link: SecureLink | null = null
  public phoneKey: Uint8Array | null = null
  public lang: string | undefined
  public verify = ''
  public device: DeviceRecord | null = null
  public helloed = false
  private closed = false
  public readonly subs = new Set<string>()
  private batch: AgentEvent[] = []
  private timer: ReturnType<typeof setTimeout> | null = null
  private drain: ReturnType<typeof setInterval> | null = null

  public constructor(
    public readonly connId: string,
    private readonly out: ChannelOut
  ) {}

  public get ready(): boolean {
    return !!this.link && !!this.device && this.helloed
  }

  public wants(e: AgentEvent): boolean {
    if (!this.ready || e.type === 'phone.via') return false
    if (LIST_EVENTS.has(e.type)) return true
    const sid = (e as { sessionId?: unknown }).sessionId
    return typeof sid === 'string' && this.subs.has(sid)
  }

  public deliver(e: AgentEvent): void {
    if (this.drain || this.closed) return
    if (this.out.buffered() > BACKPRESSURE_BYTES) return this.fallBehind()
    if (STREAM_EVENTS.has(e.type)) {
      this.batch.push(e)
      this.timer ??= setTimeout(() => this.flush(), this.out.coalesceMs)
      return
    }
    this.flush()
    if (!this.put({ t: 'evt', e })) this.put({ t: 'resync' })
  }

  public send(m: Message): boolean {
    this.flush()
    return this.put(m)
  }

  public flush(): void {
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    if (!this.batch.length) return
    const batch = this.batch.splice(0)
    if (!this.put(batch.length === 1 ? { t: 'evt', e: batch[0]! } : { t: 'evt', batch })) this.put({ t: 'resync' })
  }

  public close(): void {
    this.closed = true
    if (this.timer) clearTimeout(this.timer)
    if (this.drain) clearInterval(this.drain)
    this.timer = this.drain = null
    this.batch = []
    this.link?.close()
  }

  private put(m: Message): boolean {
    try {
      this.link?.send(m)
      return true
    } catch (e) {
      if (e instanceof ChunkError) return false
      throw e
    }
  }

  private fallBehind(): void {
    this.batch = []
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    this.drain = setInterval(() => {
      if (this.out.buffered() > BACKPRESSURE_BYTES) return
      clearInterval(this.drain!)
      this.drain = null
      this.link?.send({ t: 'resync' })
    }, DRAIN_CHECK_MS)
  }
}
