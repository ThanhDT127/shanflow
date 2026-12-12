// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export const SUPPORTED_LOCALES = ['en', 'vi'] as const
export type Locale = (typeof SUPPORTED_LOCALES)[number]

export const SOURCE_LOCALE: Locale = 'en'
export const PSEUDO_LOCALE = 'en-XA' as const
export type UiLocale = Locale | typeof PSEUDO_LOCALE

export type LanguagePref = 'system' | UiLocale

const isLocale = (tag: string): tag is Locale => (SUPPORTED_LOCALES as readonly string[]).includes(tag)

export function negotiateLocale(preferred: readonly string[]): Locale {
  for (const tag of preferred) {
    const lower = tag.toLowerCase()
    if (isLocale(lower)) return lower
    const language = lower.split(/[-_]/)[0] ?? ''
    if (isLocale(language)) return language
  }
  return SOURCE_LOCALE
}

export function resolveUiLocale(pref: LanguagePref | undefined, system: readonly string[]): UiLocale {
  return pref === undefined || pref === 'system' ? negotiateLocale(system) : pref
}

export function isLanguagePref(value: unknown): value is LanguagePref {
  return value === 'system' || value === PSEUDO_LOCALE || (typeof value === 'string' && isLocale(value))
}
