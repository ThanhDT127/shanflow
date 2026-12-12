// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export * from './locales'
export * from './translator'
export { catalogs, NAMESPACES, type Catalogs, type MessageKey, type Messages, type Namespace } from './catalog'
export { pseudoLocalize } from './pseudo'
export { createTranslator, messageArgumentNames } from './formatjs-translator'
