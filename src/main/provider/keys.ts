// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { existsSync, readFileSync } from 'fs'
import { atomicWriteSync } from '../platform/atomic-write'
import { logger } from '../platform/logger'

const klog = logger('provider/keys')

export interface SecretCipher {
  available(): boolean
  encrypt(plain: string): string
  decrypt(blob: string): string
}

interface SavedKey {
  blob: string
  end?: string
}

const SHOWN_END = 4
const MIN_FOR_END = 20

const UNREADABLE: SavedKey = { blob: '' }

const savedKey = (provider: string, entry: string | SavedKey): [string, SavedKey][] =>
  typeof entry !== 'string' ? [[provider, entry]] : provider === 'claude' ? [] : [[provider, { blob: entry }]]

export class ProviderKeyStore {
  private saved: Record<string, SavedKey> | null = null

  public constructor(
    private file: string,
    private cipher: SecretCipher
  ) {}

  public available(): boolean {
    return this.cipher.available()
  }

  private load(): Record<string, SavedKey> {
    if (this.saved) return this.saved
    try {
      const file = existsSync(this.file)
        ? (JSON.parse(readFileSync(this.file, 'utf8')) as Record<string, string | SavedKey>)
        : {}
      this.saved = Object.fromEntries(Object.entries(file).flatMap(([p, k]) => savedKey(p, k)))
    } catch (e) {
      klog.warn(`unreadable key file: ${e instanceof Error ? e.name : 'error'}`)
      this.saved = { claude: UNREADABLE }
    }
    return this.saved
  }

  public end(provider: string): string | undefined {
    return this.load()[provider]?.end
  }

  public has(provider: string): boolean {
    return Boolean(this.load()[provider])
  }

  public get(provider: string): string | undefined {
    const blob = this.load()[provider]?.blob
    if (!blob) return undefined
    try {
      return this.cipher.decrypt(blob)
    } catch (e) {
      klog.warn(`key for ${provider} undecryptable (cleared?): ${e instanceof Error ? e.message : e}`)
      return undefined
    }
  }

  public set(provider: string, key: string): void {
    const entry = { blob: this.cipher.encrypt(key), ...(key.length >= MIN_FOR_END ? { end: key.slice(-SHOWN_END) } : {}) }
    this.write({ ...this.load(), [provider]: entry })
    klog.info(`key stored for ${provider}`)
  }

  public clear(provider: string): void {
    const { [provider]: gone, ...rest } = this.load()
    if (!gone) return
    this.write(rest)
    klog.info(`key cleared for ${provider}`)
  }

  private write(next: Record<string, SavedKey>): void {
    atomicWriteSync(this.file, JSON.stringify(next))
    this.saved = next
  }

  public allSecrets(): string[] {
    return Object.keys(this.load())
      .map((p) => this.get(p))
      .filter((k): k is string => Boolean(k))
  }
}

export function redactSecrets(text: string, secrets: string[]): string {
  let out = text
  for (const s of secrets) {
    if (s.length >= 8) out = out.split(s).join('•••redacted•••')
  }
  return out
}
