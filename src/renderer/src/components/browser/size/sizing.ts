// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { BROWSER_SIZE_RANGE, type BrowserPage, type BrowserViewport, type BrowserViewportPreset } from '@shared/protocol'
import type { MessageKey } from '@shared/i18n'
import { fitBox, roomSize, type Size } from '../hostLayout'
import { browserSlot } from '../browserSlot'
import { layoutRect } from '../../../fontScale'

export const DEVICES: { preset: BrowserViewportPreset; name: MessageKey }[] = [
  { preset: 'mobile', name: 'files.browser.device.phone' },
  { preset: 'tablet', name: 'files.browser.device.tablet' },
  { preset: 'desktop', name: 'files.browser.device.laptop' }
]

export function deviceName(v: BrowserViewport): MessageKey {
  return DEVICES.find((d) => d.preset === v.preset)?.name ?? 'files.browser.device.responsive'
}

export function clampSide(n: number): number {
  return Math.min(BROWSER_SIZE_RANGE.max, Math.max(BROWSER_SIZE_RANGE.min, Math.round(n)))
}

export function frameSize(page: BrowserPage, v: BrowserViewport, slot: Size | null): Size {
  if (v.height !== undefined || !slot) return { width: v.width, height: v.height ?? v.width }
  return { width: v.width, height: Math.round(fitBox({ x: 0, y: 0, ...slot }, v, page.zoom).box.height / page.zoom) }
}

export function fitScale(page: BrowserPage, v: BrowserViewport, slot: Size | null): number {
  return slot ? fitBox({ x: 0, y: 0, ...slot }, v, page.zoom).scale : 1
}

export function responsiveFrom(page: BrowserPage): BrowserViewport {
  const el = browserSlot()?.el
  const slot = el ? layoutRect(el) : null
  if (page.viewport) return frameSize(page, page.viewport, slot)
  const { width, height } = roomSize(slot ?? { width: 800, height: 600 }, page.zoom)
  return { width: clampSide(width), height: clampSide(height) }
}
