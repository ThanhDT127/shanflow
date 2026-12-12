// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { getT } from '../../../i18n'

export const STICKY_MAX = 140

export type StickyLabel = { text: string; imgs: number; muted?: boolean }

export const OFF_WINDOW_LABEL: StickyLabel = Object.defineProperty({ imgs: 0, muted: true }, 'text', {
  get: () => getT()('thread.sticky.earlier'),
  enumerable: true
}) as StickyLabel

export const OFF = '\0off'

export function promptPreview(text: string, images?: string[]): StickyLabel {
  const imgs = images?.length ?? 0
  const normalized = text.replace(/\s+/g, ' ').trim().slice(0, STICKY_MAX)
  if (normalized) return { text: normalized, imgs }
  if (imgs) return { text: getT()('thread.sticky.images', { count: imgs }), imgs }
  return { text: '', imgs: 0 }
}
