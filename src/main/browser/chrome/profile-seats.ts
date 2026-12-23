// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ExtensionBrowser } from '@shared/protocol'
import { HostConnection, ProfileLine } from './host-connection'
import type { ProfileBook, ProfileHello } from './profile-book'

export interface SeatWaits {
  helloMs: number
  seatMs: number
  retryMs: number
  goneMs: number
}

export const SEAT_WAITS: SeatWaits = { helloMs: 2_000, seatMs: 2_000, retryMs: 20_000, goneMs: 70_000 }

interface Waiting {
  hello: ProfileHello
  timer: NodeJS.Timeout
}

interface Tries {
  first: number
  listed: boolean
  gone: NodeJS.Timeout
}

export class ProfileSeats {
  private readonly lines = new Map<string, ProfileLine>()
  private readonly seated = new Map<HostConnection, string>()
  private readonly waiting = new Map<HostConnection, Waiting>()
  private readonly told = new WeakMap<HostConnection, string>()
  private readonly tries = new Map<ExtensionBrowser | undefined, Tries>()

  public constructor(
    private readonly book: ProfileBook,
    private readonly waits: SeatWaits,
    private readonly changed: () => void
  ) {}

  public line(id: string): ProfileLine {
    const line = this.lines.get(id) ?? new ProfileLine()
    this.lines.set(id, line)
    return line
  }

  public live(): string[] {
    return [...this.seated.values()]
  }

  public turnedAway(): (ExtensionBrowser | null)[] {
    return [...this.tries].filter(([, t]) => t.listed).map(([browser]) => browser ?? null)
  }

  public greet(connection: HostConnection): void {
    connection.send({ t: 'ready' })
    this.waiting.set(connection, { hello: {}, timer: setTimeout(() => this.seat(connection), this.waits.helloMs) })
  }

  public hello(connection: HostConnection, hello: ProfileHello): void {
    const waiting = this.waiting.get(connection)
    if (!waiting) return
    clearTimeout(waiting.timer)
    waiting.hello = hello
    this.seat(connection)
  }

  public idOf(connection: HostConnection): string | undefined {
    return this.seated.get(connection)
  }

  public left(connection: HostConnection): void {
    clearTimeout(this.waiting.get(connection)?.timer)
    this.waiting.delete(connection)
    const id = this.seated.get(connection)
    if (id === undefined) return
    this.seated.delete(connection)
    this.line(id).dropped()
    for (const next of [...this.waiting.keys()]) if (Object.keys(this.waiting.get(next)!.hello).length) this.seat(next)
    this.changed()
  }

  public close(): void {
    for (const connection of [...this.waiting.keys(), ...this.seated.keys()]) connection.close()
    for (const browser of [...this.tries.keys()]) this.forgetTries(browser)
  }

  public tellNames(): void {
    const several = this.book.list().length > 1
    for (const [connection, id] of this.seated) {
      const row = this.book.get(id)
      if (!row) continue
      const told = `${several} ${row.name ?? row.start}`
      if (this.told.get(connection) === told) continue
      this.told.set(connection, told)
      connection.send({ t: 'profile', name: row.name ?? row.start, several })
    }
  }

  private seat(connection: HostConnection, waited = false): void {
    const waiting = this.waiting.get(connection)!
    clearTimeout(waiting.timer)
    const row = this.book.place(waiting.hello, new Set(this.live()), waited)
    if (!row && !waited) {
      waiting.timer = setTimeout(() => this.seat(connection, true), this.waits.seatMs)
      return
    }
    this.waiting.delete(connection)
    if (!row) return this.turnAway(connection, waiting.hello)
    this.seated.set(connection, row.id)
    this.line(row.id).connection = connection
    this.changed()
  }

  private turnAway(connection: HostConnection, { browser, extId }: ProfileHello): void {
    connection.close()
    if (extId) return
    const now = Date.now()
    const was = this.tries.get(browser)
    clearTimeout(was?.gone)
    const first = was?.first ?? now
    const listed = now - first >= this.waits.retryMs
    this.tries.set(browser, { first, listed, gone: setTimeout(() => this.forgetTries(browser), this.waits.goneMs) })
    if (listed) this.book.sawSecond(browser)
    if (listed !== was?.listed) this.changed()
  }

  private forgetTries(browser: ExtensionBrowser | undefined): void {
    clearTimeout(this.tries.get(browser)?.gone)
    if (this.tries.get(browser)?.listed) queueMicrotask(this.changed)
    this.tries.delete(browser)
  }
}
