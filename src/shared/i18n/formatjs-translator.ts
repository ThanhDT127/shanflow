// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createIntl, createIntlCache, type FormatNumberOptions, type IntlShape } from '@formatjs/intl'
import { parse, TYPE, type MessageFormatElement } from '@formatjs/icu-messageformat-parser'
import { catalogs as shippedCatalogs, type Catalogs, type MessageKey, type Messages } from './catalog'
import { PSEUDO_LOCALE, SOURCE_LOCALE, type UiLocale } from './locales'
import { pseudoLocalize } from './pseudo'
import type { MessageParams, Translator } from './translator'

const cache = createIntlCache()
const reported = new Set<string>()

function reportOnce(err: Error): void {
  if (reported.has(err.message)) return
  reported.add(err.message)
  console.warn(`[i18n] ${err.message}`)
}

const pseudoMessages = (en: Messages): Messages =>
  Object.fromEntries(Object.entries(en).map(([key, message]) => [key, pseudoLocalize(message)]))

export function createTranslator(locale: UiLocale, catalogs: Catalogs = shippedCatalogs): Translator {
  const pseudo = locale === PSEUDO_LOCALE
  const intl: IntlShape = createIntl(
    {
      locale: pseudo ? SOURCE_LOCALE : locale,
      defaultLocale: SOURCE_LOCALE,
      messages: pseudo ? pseudoMessages(catalogs.en) : { ...catalogs.en, ...catalogs[locale] },
      onError: reportOnce
    },
    cache
  )
  return {
    locale,
    t: (key: MessageKey, params?: MessageParams) => String(intl.formatMessage({ id: key }, params)),
    date: (value, opts) => intl.formatDate(value, opts),
    time: (value, opts) => intl.formatTime(value, opts),
    number: (n, opts) => intl.formatNumber(n, opts as FormatNumberOptions | undefined),
    relative: (value, unit) => intl.formatRelativeTime(value, unit),
    list: (items, type = 'conjunction') => intl.formatList(items, { type })
  }
}

export function messageArgumentNames(message: string): string[] {
  const names = new Set<string>()
  const walk = (elements: MessageFormatElement[]): void => {
    for (const el of elements) {
      if (el.type === TYPE.literal || el.type === TYPE.pound) continue
      if (el.type === TYPE.tag) {
        walk(el.children)
        continue
      }
      names.add(el.value)
      if (el.type === TYPE.plural || el.type === TYPE.select)
        for (const option of Object.values(el.options)) walk(option.value)
    }
  }
  walk(parse(message))
  return [...names].sort()
}
