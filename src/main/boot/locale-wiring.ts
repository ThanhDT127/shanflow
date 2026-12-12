// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { app } from 'electron'
import type { SettingsStore, SystemLanguages } from '../ports'
import { chromiumLanguage, LocaleService } from '../i18n/locale-service'
import { bindMainTranslator } from '../i18n/main-translator'

export function wireLocales(ports: { settings: SettingsStore; systemLanguages: SystemLanguages }, refreshMenu: () => void): LocaleService {
  const chromiumLang = chromiumLanguage(ports.settings.getSettings().language)
  if (chromiumLang) app.commandLine.appendSwitch('lang', chromiumLang)
  const locales = new LocaleService({ settings: ports.settings, system: ports.systemLanguages })
  bindMainTranslator(() => locales.translator())
  locales.onChange(refreshMenu)
  return locales
}
