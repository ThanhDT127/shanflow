// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent, SessionStatus } from '@shared/protocol'
import { createTranslator, SOURCE_LOCALE, SUPPORTED_LOCALES, type Translator } from '@shared/i18n'

export type WaitingKind = 'permission' | 'question'

export interface AlertPayload {
  host: string
  sessionId: string
  kind: 'waiting' | 'done'
  waiting?: WaitingKind
  title?: string
  hostName?: string
  text: { title: string; body?: string }
}

export type AlertFact = Pick<AlertPayload, 'sessionId' | 'kind' | 'waiting'>

const MAX_TITLE_BYTES = 120
const MAX_HOST_NAME_BYTES = 64

export function alertPayload(host: string, a: AlertFact, full: { title?: string | undefined; hostName: string } | null, words: Translator): AlertPayload {
  const plain = { title: words.t('main.alert.plain') }
  if (!full) return { host, ...a, text: plain }
  const hostName = clip(full.hostName, MAX_HOST_NAME_BYTES)
  const title = full.title ? clip(full.title, MAX_TITLE_BYTES) : undefined
  const body = words.t(a.kind === 'waiting' ? 'main.alert.waiting' : 'main.alert.done', { desktop: hostName })
  return { host, ...a, ...(title ? { title } : {}), hostName, text: title ? { title, body } : plain }
}

const translators = new Map<string, Translator>()

export function alertWords(lang: string | undefined): Translator {
  const locale = SUPPORTED_LOCALES.find((l) => l === lang) ?? SOURCE_LOCALE
  let words = translators.get(locale)
  if (!words) translators.set(locale, (words = createTranslator(locale)))
  return words
}

function clip(s: string, maxBytes: number): string {
  let out = ''
  let bytes = 0
  for (const ch of s) {
    bytes += Buffer.byteLength(ch)
    if (bytes > maxBytes) break
    out += ch
  }
  return out
}

const WAITING: Partial<Record<SessionStatus, WaitingKind>> = {
  'awaiting-permission': 'permission',
  'awaiting-input': 'question'
}

export class AlertPolicy {
  private readonly last = new Map<string, SessionStatus>()

  public alertFor(e: AgentEvent): AlertFact | null {
    if (e.type !== 'status') return null
    const before = this.last.get(e.sessionId)
    this.last.set(e.sessionId, e.status)
    if (before === e.status) return null
    const waiting = WAITING[e.status]
    if (waiting) return { sessionId: e.sessionId, kind: 'waiting', waiting }
    const ran = before === 'running' || before === 'awaiting-permission' || before === 'awaiting-input'
    return e.status === 'idle' && ran ? { sessionId: e.sessionId, kind: 'done' } : null
  }
}
