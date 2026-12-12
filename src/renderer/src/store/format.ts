// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PromptImage } from '@shared/protocol'
import { formatClock } from '@shared/schedule-time'
import { relTime } from '../components/lib/rel-time'
import { getT } from '../i18n'
export { relTime, relAgo, isJustNow } from '../components/lib/rel-time'

export function relShort(ts: number, now = Date.now()): string {
  const s = Math.floor((now - ts) / 1000)
  const t = getT()
  if (s < 60) return t('chrome.time.seconds', { n: Math.max(1, s) })
  if (s < 3600) {
    const r = s % 60
    const m = Math.floor(s / 60)
    return r ? t('chrome.time.minutesSeconds', { m, s: r }) : t('chrome.time.minutes', { n: m })
  }
  return relTime(ts, now)
}

export function absoluteTime(ts: number): string {
  const date = getT().date(ts, { weekday: 'short', month: 'short', day: 'numeric' })
  return `${date} · ${formatClock(ts)}`
}

export function formatTokens(n: number): string {
  if (n >= 1_000_000) {
    const m = n / 1_000_000
    return `${m >= 100 || Number.isInteger(m) ? Math.round(m) : m.toFixed(1)}M`
  }
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`
  return String(Math.round(n))
}

export function cacheHitPct(cacheReadInputTokens: number, totalInputTokens: number): string {
  if (totalInputTokens <= 0) return '0%'
  return `${Math.round((cacheReadInputTokens / totalInputTokens) * 100)}%`
}

export function dataUrlToPromptImage(url: string): PromptImage | null {
  const m = /^data:([^;,]+);base64,(.*)$/s.exec(url)
  return m ? { mediaType: m[1]!, data: m[2]! } : null
}
