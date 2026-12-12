// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { getT } from '../../i18n'

export function relAge(epochMs: number): string {
  const t = getT()
  const mins = Math.floor((Date.now() - epochMs) / 60_000)
  if (mins < 1) return t('chrome.time.justNow')
  if (mins < 60) return t('chrome.age.mins', { n: mins })
  const hours = Math.floor(mins / 60)
  if (hours < 24) return t('chrome.age.hours', { n: hours })
  const days = Math.floor(hours / 24)
  if (days < 30) return t('chrome.age.days', { n: days })
  const months = Math.floor(days / 30)
  if (months < 12) return t('chrome.age.months', { n: months })
  return t('chrome.age.years', { n: Math.floor(days / 365) })
}
