// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ProviderId } from '@shared/protocol'
import { logger } from '../platform/logger'

const log = logger('provider/key-check')

export type KeyCheck = 'accepted' | 'refused' | 'unchecked'
export type KeyChecker = (key: string, signal: AbortSignal) => Promise<KeyCheck>
export type KeyCheckers = Partial<Record<ProviderId, KeyChecker>>

const CHECK_TIMEOUT_MS = 10_000
const CHECK_MODEL = 'claude-haiku-5-5'
const HEADER_SAFE = /^[\x21-\x7e]+$/

export function checkAnthropicKey(baseUrl: string): KeyChecker {
  return async (key, signal) => {
    if (!HEADER_SAFE.test(key)) return 'refused'
    try {
      const res = await fetch(`${baseUrl}/v1/messages/count_tokens`, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.any([signal, AbortSignal.timeout(CHECK_TIMEOUT_MS)]),
        headers: { 'content-type': 'application/json', 'anthropic-version': '2023-06-01', 'x-api-key': key },
        body: JSON.stringify({ model: CHECK_MODEL, messages: [{ role: 'user', content: 'hi' }] })
      })
      log.info(`Anthropic key check: ${res.status}`)
      return res.ok ? 'accepted' : res.status === 401 ? 'refused' : 'unchecked'
    } catch (e) {
      log.info(`Anthropic key check didn’t finish: ${e instanceof Error ? e.name : 'error'}`)
      return 'unchecked'
    }
  }
}
