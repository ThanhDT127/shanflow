// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { create } from 'zustand'
import { createTranslator, SOURCE_LOCALE, type Translator, type UiLocale } from '@shared/i18n'

export type T = Translator['t'] & Translator

function callableTranslator(locale: UiLocale): T {
  const translator = createTranslator(locale)
  return Object.assign(translator.t, translator)
}

const useTranslator = create<{ t: T }>(() => ({ t: callableTranslator(SOURCE_LOCALE) }))

export const useT = (): T => useTranslator((s) => s.t)

export const getT = (): T => useTranslator.getState().t

export async function initI18n(): Promise<void> {
  window.addEventListener('focus', () => void refreshLocale())
  await refreshLocale()
}

export async function refreshLocale(): Promise<void> {
  const locale = await window.api.getLocale().catch(() => null)
  if (!locale || locale === getT().locale) return
  document.documentElement.lang = locale
  useTranslator.setState({ t: callableTranslator(locale) })
}
