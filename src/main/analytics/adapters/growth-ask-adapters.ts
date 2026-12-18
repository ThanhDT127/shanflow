// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { net } from 'electron'
import type { QuitAnswer } from '@shared/protocol'
import { feedbackBody, type AskState, type AskStore, type QuitAnswerSender } from '../growth-asks'
import { atomicWriteSync, loadJsonFileSync } from '../../platform/atomic-write'
import { logger } from '../../platform/logger'

const log = logger('analytics/asks')

const ROUTE = '/v1/feedback'
const SEND_MS = 3000

export class JsonAskStore implements AskStore {
  public constructor(private readonly file: string) {}

  public load(): AskState | undefined {
    try {
      const loaded = loadJsonFileSync<AskState>(this.file)
      return loaded.present && typeof loaded.value?.firstSeen === 'number' ? loaded.value : undefined
    } catch (e) {
      log.warn(`asks ledger unreadable, starting empty: ${String(e)}`)
      return undefined
    }
  }

  public save(state: AskState): void {
    try {
      atomicWriteSync(this.file, JSON.stringify(state))
    } catch (e) {
      log.error(`asks ledger write failed: ${String(e)}`)
    }
  }
}

export function httpQuitAnswerSender(apiUrl: string, meta: { appVersion: string; platform: NodeJS.Platform }): QuitAnswerSender {
  const url = apiUrl.replace(/\/+$/, '') + ROUTE
  return async (answer: QuitAnswer) => {
    try {
      await net.fetch(url, {
        method: 'POST',
        credentials: 'omit',
        signal: AbortSignal.timeout(SEND_MS),
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(feedbackBody(answer, meta))
      })
    } catch {
    }
  }
}
