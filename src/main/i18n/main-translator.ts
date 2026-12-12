// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createTranslator, SOURCE_LOCALE, type Translator } from '@shared/i18n'

let source: (() => Translator) | undefined
let english: Translator | undefined

export function bindMainTranslator(get: () => Translator): void {
  source = get
}

export function mainT(): Translator {
  return source?.() ?? (english ??= createTranslator(SOURCE_LOCALE))
}
