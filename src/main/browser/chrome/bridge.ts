// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import net from 'node:net'
import { join } from 'node:path'
import { EXTENSION_BROWSERS, type ChromeExtensionStatus, type ExtensionBrowser, type ExtensionStore } from '@shared/protocol'
import type { ChromeExtension, ChromeTabEvent } from '../../ports'
import { logger } from '../../platform/logger'
import { frame, FrameReader } from './host-framing'
import type { StorePages } from './store-pages'
import { channelPath, helloFile, hostDir } from './native-host/paths'

const log = logger('browser/chrome')

const TOKEN_MS = 5_000
const REQUEST_MS = 30_000

export class ChromeUnavailable extends Error {
  public constructor() {
    super('The browser is not connected.')
    this.name = 'ChromeUnavailable'
  }
}

export class ChromeCommandError extends Error {
  public constructor(message: string) {
    super(message)
    this.name = 'ChromeCommandError'
  }
}

interface Pending {
  resolve: (value: unknown) => void
  reject: (err: Error) => void
  done: () => void
}

type Inbound =
  | { t: 'host'; token?: unknown }
  | { t: 'res'; id: number; result?: unknown; error?: string }
  | { t: 'event'; tabId: number; method: string; params: unknown }
  | { t: 'detached'; tabId: number }
  | { t: 'hello'; browser?: unknown }

export interface ChromeBridgeOptions {
  userData: string
  folder: string
  stores?: StorePages | undefined
  platform?: NodeJS.Platform
  channel?: string
}

export class ChromeBridge implements ChromeExtension {
  private readonly platform: NodeJS.Platform
  private readonly channel: string
  private readonly knownFile: string
  private isKnown: boolean
  private server: net.Server | undefined
  private holder: net.Socket | undefined
  private enabled = true
  private live: net.Socket | undefined
  private browser: ExtensionBrowser | undefined
  private token = ''
  private seq = 0
  private readonly pending = new Map<number, Pending>()
  private readonly statusListeners = new Set<(status: ChromeExtensionStatus) => void>()
  private readonly tabListeners = new Set<(event: ChromeTabEvent) => void>()

  public constructor(private readonly opts: ChromeBridgeOptions) {
    this.platform = opts.platform ?? process.platform
    this.channel = opts.channel ?? channelPath(opts.userData, this.platform)
    this.knownFile = join(opts.userData, 'browser-extension-known')
    this.isKnown = existsSync(this.knownFile)
  }

  public async start(): Promise<void> {
    mkdirSync(this.opts.userData, { recursive: true })
    if (this.windows()) this.writeHello()
    else rmSync(this.channel, { force: true })
    const server = net.createServer((socket) => this.accept(socket))
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject)
      server.listen(this.channel, () => resolve())
    })
    if (!this.windows()) chmodSync(this.channel, 0o600)
    this.server = server
  }

  public status(): ChromeExtensionStatus {
    return {
      connected: this.live !== undefined,
      folder: this.opts.folder,
      ...(this.opts.stores && { stores: Object.keys(this.opts.stores) as ExtensionStore[] }),
      ...(this.live && this.browser ? { browser: this.browser } : {})
    }
  }

  public storePage(store: ExtensionStore): string | undefined {
    return this.opts.stores?.[store]
  }

  public known(): boolean {
    return this.isKnown
  }

  public onStatus(cb: (status: ChromeExtensionStatus) => void): () => void {
    this.statusListeners.add(cb)
    return () => this.statusListeners.delete(cb)
  }

  public onTabEvent(cb: (event: ChromeTabEvent) => void): () => void {
    this.tabListeners.add(cb)
    return () => this.tabListeners.delete(cb)
  }

  public request<T>(method: string, params: object, signal?: AbortSignal): Promise<T> {
    const live = this.live
    if (!live) return Promise.reject(new ChromeUnavailable())
    if (signal?.aborted) return Promise.reject(new ChromeCommandError('stopped'))
    const id = ++this.seq
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => settle(() => reject(new ChromeCommandError(`${method} timed out`))), REQUEST_MS)
      const onAbort = (): void => settle(() => reject(new ChromeCommandError('stopped')))
      const done = (): void => {
        clearTimeout(timer)
        signal?.removeEventListener('abort', onAbort)
        this.pending.delete(id)
      }
      const settle = (fn: () => void): void => {
        done()
        fn()
      }
      signal?.addEventListener('abort', onAbort, { once: true })
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject, done })
      live.write(frame({ t: 'req', id, method, params }))
    })
  }

  public setEnabled(on: boolean): void {
    this.enabled = on
    if (!on) this.holder?.destroy()
  }

  public async stop(): Promise<void> {
    this.holder?.destroy()
    const server = this.server
    this.server = undefined
    if (!server) return
    await new Promise<void>((resolve) => server.close(() => resolve()))
    if (!this.windows()) rmSync(this.channel, { force: true })
  }

  private windows(): boolean {
    return this.platform === 'win32'
  }

  private writeHello(): void {
    this.token = randomBytes(32).toString('hex')
    mkdirSync(hostDir(this.opts.userData), { recursive: true })
    writeFileSync(helloFile(this.opts.userData), frame({ t: 'host', token: this.token }), { mode: 0o600 })
  }

  private accept(socket: net.Socket): void {
    if (this.holder || !this.enabled) return void socket.destroy()
    this.holder = socket
    const reader = new FrameReader()
    let proven = !this.windows()
    const timer = proven ? undefined : setTimeout(() => socket.destroy(), TOKEN_MS)
    socket.on('error', () => socket.destroy())
    socket.on('close', () => {
      clearTimeout(timer)
      this.dropped(socket)
    })
    socket.on('data', (chunk: Buffer) => {
      let msgs: unknown[]
      try {
        msgs = reader.push(chunk)
      } catch (err) {
        log.warn(`dropped the host: ${String(err)}`)
        return void socket.destroy()
      }
      for (const msg of msgs) {
        if (proven) {
          this.handle(msg as Inbound)
          continue
        }
        clearTimeout(timer)
        if (!this.tokenHolds(msg)) {
          log.warn('refused a host connection: wrong token')
          return void socket.destroy()
        }
        proven = true
        this.adopt(socket)
      }
    })
    if (proven) this.adopt(socket)
  }

  private tokenHolds(msg: unknown): boolean {
    const token = (msg as Partial<Inbound> | undefined)?.t === 'host' ? (msg as { token?: unknown }).token : undefined
    if (typeof token !== 'string') return false
    const want = Buffer.from(this.token)
    const got = Buffer.from(token)
    return want.length === got.length && timingSafeEqual(want, got)
  }

  private adopt(socket: net.Socket): void {
    this.live = socket
    socket.write(frame({ t: 'ready' }))
    if (!this.isKnown) {
      this.isKnown = true
      writeFileSync(this.knownFile, '')
    }
    log.info('extension connected')
    this.changed()
  }

  private dropped(socket: net.Socket): void {
    if (this.holder !== socket) return
    this.holder = undefined
    if (this.live !== socket) return
    this.live = undefined
    this.browser = undefined
    for (const p of [...this.pending.values()]) {
      p.done()
      p.reject(new ChromeUnavailable())
    }
    log.info('extension disconnected')
    this.changed()
  }

  private handle(msg: Inbound | undefined): void {
    if (typeof msg !== 'object' || msg === null) return
    if (msg.t === 'res') {
      const p = this.pending.get(msg.id)
      if (!p) return
      p.done()
      if (typeof msg.error === 'string') p.reject(new ChromeCommandError(msg.error))
      else p.resolve(msg.result)
      return
    }
    if (msg.t === 'event') return this.tab({ kind: 'cdp', tabId: msg.tabId, method: msg.method, params: msg.params })
    if (msg.t === 'detached') this.tab({ kind: 'detached', tabId: msg.tabId })
    if (msg.t === 'hello') this.named(msg.browser)
  }

  private named(browser: unknown): void {
    this.browser = EXTENSION_BROWSERS.find((b) => b === browser)
    this.changed()
  }

  private tab(event: ChromeTabEvent): void {
    for (const cb of this.tabListeners) cb(event)
  }

  private changed(): void {
    const status = this.status()
    for (const cb of this.statusListeners) cb(status)
  }
}
