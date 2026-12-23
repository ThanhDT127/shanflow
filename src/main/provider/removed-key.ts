// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { randomBytes } from 'node:crypto'

const TOKEN_PREFIX = 'cc-loopback-'

export const newProxyToken = (): string => `${TOKEN_PREFIX}${randomBytes(24).toString('hex')}`

export class RemovedKey {
  private readonly running = new Map<string, number>()
  private key: string | undefined
  private users = new Set<string>()

  public process(token: string, started: boolean): void {
    if (!token.startsWith(TOKEN_PREFIX)) return
    const left = (this.running.get(token) ?? 0) + (started ? 1 : -1)
    if (left > 0) this.running.set(token, left)
    else {
      this.running.delete(token)
      this.users.delete(token)
      if (this.users.size === 0) this.key = undefined
    }
  }

  public keep(key: string | undefined): void {
    this.users = new Set(key === undefined ? [] : this.running.keys())
    this.key = this.users.size ? key : undefined
  }

  public forget(): void {
    this.keep(undefined)
  }

  public for(token: string): string | undefined {
    return this.users.has(token) ? this.key : undefined
  }

  public secrets(): string[] {
    return this.key === undefined ? [] : [this.key]
  }
}
