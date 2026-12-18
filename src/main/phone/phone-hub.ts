// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent } from '@shared/protocol'
import { PhoneChannel } from './channel'
import type { DeviceRecord, DeviceStore } from './devices'
import type { PhoneIdentity } from './identity'
import type { PairingWindow } from './pairing'
import { CallError, PhoneRouter, type PhoneCallHost } from './rpc-router'
import type { SessionLedger } from './session-ledger'
import {
  CALLS,
  FrameKind,
  HANDSHAKE_TIMEOUT_MS,
  HandshakeError,
  PROTO,
  respond,
  SecureLink,
  type ByeReason,
  type Hello,
  type Message,
  type PushSubscriptionData,
  type Req
} from './wire'

export interface HubDeps {
  identity: PhoneIdentity
  devices: DeviceStore
  pairing: PairingWindow
  router: PhoneRouter
  ledger: SessionLedger
  send(kind: FrameKind, connId: string, payload?: Uint8Array): void
  buffered(): number
  hello: { app: string; hostName: string }
  coalesceMs: number
  now(): number
  log(line: string): void
  changed(): void
}

const BYE_AFTER = new Set(['code-used', 'pair-closed'])
const FORGET_CLOSE_MS = 50
const UNPAIRED_MS = 2 * 60_000

export class PhoneHub {
  private readonly channels = new Map<string, PhoneChannel>()

  public constructor(private readonly d: HubDeps) {}

  public open(connId: string): void {
    this.drop(connId, false)
    const ch = new PhoneChannel(connId, { buffered: () => this.d.buffered(), coalesceMs: this.d.coalesceMs })
    this.channels.set(connId, ch)
    setTimeout(() => this.channels.get(connId) === ch && !ch.helloed && this.drop(connId, true), HANDSHAKE_TIMEOUT_MS)
  }

  public data(connId: string, payload: Uint8Array): void {
    const ch = this.channels.get(connId)
    if (!ch) return
    if (ch.link) return ch.link.receive(payload)
    try {
      const { message2, session } = respond(this.d.identity.x, payload)
      this.d.send(FrameKind.DATA, connId, message2)
      ch.phoneKey = session.remoteStatic
      ch.link = new SecureLink(
        session,
        (b) => this.d.send(FrameKind.DATA, connId, b),
        (m) => this.onMessage(ch, m),
        (why) => {
          this.d.log(`phone channel fault (${why})`)
          this.drop(connId, true)
        }
      )
    } catch (e) {
      this.d.log(`phone handshake failed (${e instanceof HandshakeError ? e.message : 'error'})`)
      this.drop(connId, true)
    }
  }

  public drop(connId: string, tellRelay: boolean): void {
    const ch = this.channels.get(connId)
    if (!ch) return
    ch.close()
    this.channels.delete(connId)
    if (tellRelay) this.d.send(FrameKind.CLOSE, connId)
    if (ch.device) this.d.changed()
  }

  public dropAll(tellRelay: boolean): void {
    for (const id of [...this.channels.keys()]) this.drop(id, tellRelay)
  }

  public byeAll(reason: ByeReason, match: (d: DeviceRecord | null) => boolean = () => true): void {
    for (const ch of [...this.channels.values()]) if (match(ch.device)) this.bye(ch, reason)
  }

  public fanOut(e: AgentEvent): void {
    for (const ch of this.channels.values()) if (ch.wants(e)) ch.deliver(e)
  }

  public connectedIds(): Set<string> {
    return new Set([...this.channels.values()].filter((c) => c.ready).map((c) => c.device!.id))
  }

  public watching(deviceId: string, sessionId: string): boolean {
    return [...this.channels.values()].some((c) => c.ready && c.device!.id === deviceId && c.subs.has(sessionId))
  }

  private bye(ch: PhoneChannel, reason: ByeReason): void {
    ch.send({ t: 'bye', reason })
    this.drop(ch.connId, true)
  }

  private onMessage(ch: PhoneChannel, m: Message): void {
    if (m.t === 'hello') return this.hello(ch)
    if (m.t === 'req') void this.request(ch, m)
  }

  private hello(ch: PhoneChannel): void {
    if (ch.helloed) return
    ch.device = this.d.devices.byKey(ch.phoneKey!) ?? null
    if (!ch.device && !this.d.pairing.accepting()) return this.bye(ch, 'pair-closed')
    ch.helloed = true
    if (!ch.device) setTimeout(() => this.channels.get(ch.connId) === ch && !ch.device && this.bye(ch, 'pair-closed'), UNPAIRED_MS)
    const hello: Hello = {
      t: 'hello',
      proto: PROTO,
      app: this.d.hello.app,
      caps: [...CALLS],
      host: { name: this.d.hello.hostName },
      vapid: this.d.identity.vapid.publicKey
    }
    ch.send(hello)
    if (ch.device) this.seen(ch.device)
  }

  private seen(device: DeviceRecord): void {
    this.d.devices.update(device.id, { lastSeenAt: this.d.now() })
    this.d.changed()
  }

  private async request(ch: PhoneChannel, m: Req): Promise<void> {
    try {
      const ok = await this.call(ch, m)
      if (!ch.send({ t: 'res', id: m.id, ok: ok ?? null })) ch.send({ t: 'res', id: m.id, err: { code: 'failed', message: 'reply too large' } })
      if (m.call === 'subscribe' && typeof m.args[0] === 'string' && ch.subs.has(m.args[0]))
        for (const e of this.d.ledger.openState(m.args[0])) ch.deliver(e)
    } catch (e) {
      const err = e instanceof CallError ? e : new CallError('failed', e instanceof Error ? e.message : 'failed')
      ch.send({ t: 'res', id: m.id, err: { code: err.code, message: err.message } })
      if (BYE_AFTER.has(err.code)) this.bye(ch, err.code as ByeReason)
      else if (err.code === 'code-wrong') this.drop(ch.connId, true)
    }
  }

  private call(ch: PhoneChannel, m: Req): Promise<unknown> | unknown {
    if (!PhoneRouter.known(m.call)) throw new CallError('unsupported', m.call)
    if (!ch.helloed) throw new CallError('not-paired', 'hello first')
    if (!ch.device) {
      if (m.call !== 'pair') throw new CallError('not-paired', 'pair first')
      return this.pair(ch, m.args)
    }
    this.d.log(`phone ${ch.device.id} ${m.call} ${typeof m.args[0] === 'string' && m.call !== 'pair' ? m.args[0] : ''}`)
    if (m.call === 'pair') return { deviceId: ch.device.id }
    return this.d.router.call(m.call, m.args, this.callHost(ch, ch.device))
  }

  private pair(ch: PhoneChannel, args: unknown[]): { deviceId: string } {
    const [code, name] = args
    const check = this.d.pairing.check(code)
    if (!check.ok) throw new CallError(check.code, 'pairing refused')
    if (typeof name !== 'string' || !name.trim() || name.length > 64) throw new CallError('bad-args', 'device name')
    const device = this.d.devices.add(name.trim(), ch.phoneKey!)
    this.d.pairing.paired(device.name)
    ch.device = device
    this.d.log(`phone paired ${device.id}`)
    this.d.changed()
    return { deviceId: device.id }
  }

  private callHost(ch: PhoneChannel, device: DeviceRecord): PhoneCallHost {
    return {
      subscribe: (sid) => void ch.subs.add(sid),
      unsubscribe: (sid) => void ch.subs.delete(sid),
      forget: () => {
        this.d.devices.remove(device.id)
        ch.device = null
        this.byeAll('removed', (d) => d?.id === device.id)
        this.d.changed()
        setTimeout(() => this.drop(ch.connId, true), FORGET_CLOSE_MS)
      },
      setPush: (sub: PushSubscriptionData | null) => this.d.devices.update(device.id, { push: sub }),
      setAlerts: (mode) => this.d.devices.update(device.id, { alerts: mode })
    }
  }
}
