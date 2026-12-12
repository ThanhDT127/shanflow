// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createTranslator, resolveUiLocale, SUPPORTED_LOCALES, type LanguagePref, type Locale, type Translator, type UiLocale } from '@shared/i18n'
import type { SettingsStore, SystemLanguages } from '../ports'

interface LocaleServiceDeps {
  settings: Pick<SettingsStore, 'getSettings'>
  system: SystemLanguages
}

export class LocaleService {
  private resolved: { locale: UiLocale; translator: Translator } | undefined
  private readonly listeners = new Set<(locale: UiLocale) => void>()

  public constructor(private readonly deps: LocaleServiceDeps) {}

  public locale(): UiLocale {
    return this.current().locale
  }

  public translator(): Translator {
    return this.current().translator
  }

  public onChange(listener: (locale: UiLocale) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  public languageSaved(): void {
    const locale = this.resolve()
    if (this.resolved?.locale === locale) return
    this.resolved = { locale, translator: createTranslator(locale) }
    for (const listener of this.listeners) listener(locale)
  }

  private current(): { locale: UiLocale; translator: Translator } {
    if (!this.resolved) {
      const locale = this.resolve()
      this.resolved = { locale, translator: createTranslator(locale) }
    }
    return this.resolved
  }

  private resolve(): UiLocale {
    return resolveUiLocale(this.deps.settings.getSettings().language, this.deps.system.preferredSystemLanguages())
  }
}

export function chromiumLanguage(pref: LanguagePref | undefined): Locale | undefined {
  return SUPPORTED_LOCALES.find((locale) => locale === pref)
}
