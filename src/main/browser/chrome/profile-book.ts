// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { randomUUID } from 'node:crypto'
import type { ExtensionBrowser } from '@shared/protocol'

export interface ProfileHello {
  browser?: ExtensionBrowser | undefined
  extId?: string | undefined
}

export interface ProfileRecord extends ProfileHello {
  id: string
  start: string
  name?: string
  second?: true
  pickedAt?: number
}

export interface ProfileFile {
  read(): ProfileRecord[]
  write(rows: ProfileRecord[]): void
}

const UNNAMED = 'Browser'
const same = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase()

export class ProfileBook {
  private rows: ProfileRecord[]

  public constructor(private readonly file: ProfileFile) {
    this.rows = file.read()
  }

  public list(): readonly ProfileRecord[] {
    return this.rows
  }

  public get(id: string): ProfileRecord | undefined {
    return this.rows.find((r) => r.id === id)
  }

  public label({ name, start, browser }: ProfileRecord): string {
    if (!name) return start
    return !browser || name.startsWith(browser) ? name : `${browser} · ${name}`
  }

  public place(hello: ProfileHello, live: ReadonlySet<string>, waited = false): ProfileRecord | undefined {
    const old = this.rows.find((r) => r.browser === hello.browser && !r.extId)
    if (!hello.extId) return old ? this.unlessLive(old, live) : this.add(hello)
    const own = this.rows.find((r) => r.extId === hello.extId)
    if (own) return this.unlessLive(own, live)
    if (!old || old.second || this.rows.some((r) => r !== old && r.browser === hello.browser)) return this.add(hello)
    if (!live.has(old.id)) return this.save({ ...old, extId: hello.extId })
    return waited ? this.add(hello) : undefined
  }

  public sawSecond(browser: ExtensionBrowser | undefined): void {
    const old = this.rows.find((r) => r.browser === browser && !r.extId)
    if (old && !old.second) this.save({ ...old, second: true })
  }

  public rename(id: string, name: string): boolean {
    const row = this.get(id)
    if (!row) return false
    const { name: _was, ...rest } = row
    const next: ProfileRecord = name.trim() ? { ...rest, name: name.trim() } : rest
    if (this.rows.some((r) => r.id !== id && same(this.label(r), this.label(next)))) return false
    this.save(next)
    return true
  }

  public picked(id: string, at: number): void {
    const row = this.get(id)
    if (row) this.save({ ...row, pickedAt: at })
  }

  public forget(id: string): void {
    this.keep(this.rows.filter((r) => r.id !== id))
  }

  private unlessLive(row: ProfileRecord, live: ReadonlySet<string>): ProfileRecord | undefined {
    return live.has(row.id) ? undefined : row
  }

  private add(hello: ProfileHello): ProfileRecord {
    const row = { id: randomUUID(), start: this.startName(hello.browser ?? UNNAMED), ...hello }
    this.keep([...this.rows, row])
    return row
  }

  private startName(base: string): string {
    const taken = (name: string): boolean => this.rows.some((r) => same(r.start, name) || same(this.label(r), name))
    let n = 1
    while (taken(n === 1 ? base : `${base} ${n}`)) n++
    return n === 1 ? base : `${base} ${n}`
  }

  private save(row: ProfileRecord): ProfileRecord {
    this.keep(this.rows.map((r) => (r.id === row.id ? row : r)))
    return row
  }

  private keep(rows: ProfileRecord[]): void {
    this.rows = rows
    this.file.write(rows)
  }
}
