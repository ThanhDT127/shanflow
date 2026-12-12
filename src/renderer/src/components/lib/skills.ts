// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { getT } from '../../i18n'

export function inheritLabel(inherit: Set<string>, total: number): string {
  return inherit.size === total ? getT()('chrome.skills.inheritAll') : getT()('chrome.skills.inherit', { n: inherit.size })
}
