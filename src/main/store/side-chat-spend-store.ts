// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { appendFileSync, mkdirSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { AsideUsage, SideChatSpend, SideChatSpendLog } from '../ports'
import { logger } from '../platform/logger'

const log = logger('side-chat-spend')

const isSpend = (v: unknown): v is SideChatSpend => {
  const s = v as Partial<SideChatSpend> | null
  return typeof s?.at === 'number' && typeof s.sessionId === 'string' && typeof s.inputTotal === 'number' && typeof s.output === 'number'
}

export class SideChatSpendStore implements SideChatSpendLog {
  public constructor(
    private readonly file: string,
    private readonly now: () => number = Date.now
  ) {}

  public record(sessionId: string, usage: AsideUsage): void {
    const spend: SideChatSpend = { at: this.now(), sessionId, ...usage }
    try {
      mkdirSync(dirname(this.file), { recursive: true })
      appendFileSync(this.file, `${JSON.stringify(spend)}\n`, 'utf8')
    } catch (err) {
      log.warn(`side chat spend of ${sessionId.slice(0, 8)} not written: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  public async spends(): Promise<SideChatSpend[]> {
    const text = await readFile(this.file, 'utf8').catch(() => '')
    return text.split('\n').flatMap((line) => {
      if (!line.trim()) return []
      try {
        const v: unknown = JSON.parse(line)
        return isSpend(v) ? [v] : []
      } catch {
        return []
      }
    })
  }
}
