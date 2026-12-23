// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PhoneRelayState } from '@shared/protocol'
import { decodeDesktopFrame, desktopSocketUrl, encodeDesktopFrame, FrameKind, fromBase64Url, parseDesktopControl, toBase64Url } from './wire'
import { signJoin } from './wire/relay-auth'
import type { PhoneIdentity } from './identity'

export interface RelayHandlers {
  open(connId: string): void
  data(connId: string, payload: Uint8Array): void
  close(connId: string): void
  state(s: Exclude<PhoneRelayState, 'off'>): void
}

const RETRY_FIRST_MS = 1000
const RETRY_MAX_MS = 30_000
const PING_MS = 30_000
const JOIN_MS = 15_000

export class RelayLink {
  private ws: WebSocket | null = null
  private retry: ReturnType<typeof setTimeout> | null = null
  private beat: ReturnType<typeof setInterval> | null = null
  private heard = 0
  private backoff = RETRY_FIRST_MS
  private running = false

  public constructor(
    private readonly relay: string,
    private readonly identity: PhoneIdentity,
    private readonly on: RelayHandlers,
    private readonly timing = { pingMs: PING_MS, joinMs: JOIN_MS }
  ) {}

  public start(): void {
    if (this.running) return
    this.running = true
    this.connect()
  }

  public stop(): void {
    this.running = false
    if (this.retry) clearTimeout(this.retry)
    this.retry = null
    this.quiet()
    const ws = this.ws
    this.ws = null
    ws?.close()
  }

  public send(kind: FrameKind, connId: string, payload?: Uint8Array): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(encodeDesktopFrame(kind, connId, payload) as Uint8Array<ArrayBuffer>)
  }

  public buffered(): number {
    return this.ws?.bufferedAmount ?? 0
  }

  private connect(): void {
    if (this.backoff === RETRY_FIRST_MS) this.on.state('connecting')
    const ws = new WebSocket(desktopSocketUrl(this.relay, this.identity.room))
    ws.binaryType = 'arraybuffer'
    this.ws = ws
    let ready = false
    ws.addEventListener('message', (ev: MessageEvent) => {
      if (this.ws !== ws) return
      this.heard = Date.now()
      if (typeof ev.data === 'string') {
        ready = ready || this.control(ws, ev.data)
        return
      }
      if (ready) this.frame(new Uint8Array(ev.data as ArrayBuffer))
    })
    ws.addEventListener('close', () => this.lost(ws))
    ws.addEventListener('error', () => undefined)
    setTimeout(() => {
      if (!ready) this.drop(ws)
    }, this.timing.joinMs)
  }

  private control(ws: WebSocket, text: string): boolean {
    const c = parseDesktopControl(text)
    if (c?.t === 'challenge') {
      let nonce: Uint8Array
      try {
        nonce = fromBase64Url(c.nonce)
      } catch {
        this.drop(ws)
        return false
      }
      const sig = signJoin(this.identity.ed.secretKey, this.identity.room, nonce)
      ws.send(JSON.stringify({ t: 'auth', key: toBase64Url(this.identity.ed.publicKey), sig: toBase64Url(sig) }))
      return false
    }
    if (c?.t !== 'ready') return false
    this.backoff = RETRY_FIRST_MS
    this.on.state('online')
    this.beat = setInterval(() => {
      if (Date.now() - this.heard > 2 * this.timing.pingMs) return this.drop(ws)
      if (ws.readyState === WebSocket.OPEN) ws.send('ping')
    }, this.timing.pingMs)
    return true
  }

  private frame(bytes: Uint8Array): void {
    const f = decodeDesktopFrame(bytes)
    if (!f) return
    if (f.kind === FrameKind.OPEN) this.on.open(f.connId)
    else if (f.kind === FrameKind.CLOSE) this.on.close(f.connId)
    else this.on.data(f.connId, f.payload)
  }

  private drop(ws: WebSocket): void {
    ws.close()
    this.lost(ws)
  }

  private quiet(): void {
    if (this.beat) clearInterval(this.beat)
    this.beat = null
  }

  private lost(ws: WebSocket): void {
    if (this.ws !== ws) return
    this.ws = null
    this.quiet()
    if (!this.running) return
    this.on.state('retrying')
    const wait = this.backoff * (0.75 + Math.random() / 2)
    this.backoff = Math.min(this.backoff * 2, RETRY_MAX_MS)
    this.retry = setTimeout(() => {
      this.retry = null
      if (this.running) this.connect()
    }, wait)
  }
}
