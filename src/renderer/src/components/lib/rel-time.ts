// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { getT } from '../../i18n'

export const isJustNow = (ts: number, now = Date.now()): boolean => now - ts < 60000

export function relTime(ts: number, now = Date.now()): string {
  const t = getT()
  const m = Math.floor((now - ts) / 60000)
  if (m < 1) return t('chrome.time.now')
  if (m < 60) return t('chrome.time.minutes', { n: m })
  const h = Math.floor(m / 60)
  if (h < 24) return t('chrome.time.hours', { n: h })
  return t('chrome.time.days', { n: Math.floor(h / 24) })
}

export function relAgo(ts: number): string {
  return isJustNow(ts) ? getT()('chrome.time.justNow') : getT()('chrome.time.ago', { time: relTime(ts) })
}
