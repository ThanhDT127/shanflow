// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { MessageKey } from '@shared/i18n'
import { getT } from '../../i18n'

const STARTERS: Record<'empty' | 'files', readonly MessageKey[]> = {
  empty: ['chrome.starters.todoApp', 'chrome.starters.game', 'chrome.starters.homepage'],
  files: ['chrome.starters.explain', 'chrome.starters.findBug', 'chrome.starters.readme']
}

export const starters = (kind: 'empty' | 'files', t: (key: MessageKey) => string = getT()): string[] => STARTERS[kind].map((key) => t(key))
