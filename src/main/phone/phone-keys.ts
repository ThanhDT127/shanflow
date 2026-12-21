// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { rmSync } from 'node:fs'
import type { PhoneStartError } from '@shared/protocol'
import { KeysUnreadable, loadIdentity, type PhoneIdentity, type PhoneVault } from './identity'

export type KeysOpened = 'ok' | 'renewed' | 'failed'

export class PhoneKeys {
  private identity: PhoneIdentity | null = null
  private failed = false

  public constructor(
    private readonly file: string,
    private readonly vault: PhoneVault,
    private readonly log: (line: string) => void
  ) {}

  public get(): PhoneIdentity {
    return (this.identity ??= loadIdentity(this.file, this.vault))
  }

  public get current(): PhoneIdentity | null {
    return this.identity
  }

  public get error(): PhoneStartError | undefined {
    return this.failed ? 'keys' : undefined
  }

  public open(renew: boolean): KeysOpened {
    try {
      this.get()
      this.failed = false
      return 'ok'
    } catch (err) {
      this.log(`phone start failed (${err instanceof Error ? err.message : String(err)})`)
      this.failed = true
      if (!renew || !(err instanceof KeysUnreadable)) return 'failed'
    }
    rmSync(this.file, { force: true })
    return this.open(false) === 'ok' ? 'renewed' : 'failed'
  }
}
