// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { getT } from '../../i18n'

export function replySuffix(needsResponse: boolean | undefined): string {
  if (needsResponse === undefined) return ''
  return ` · ${getT()(needsResponse ? 'thread.reply.asks' : 'thread.reply.none')}`
}
