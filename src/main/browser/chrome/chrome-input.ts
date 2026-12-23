// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AppToolImage, Point } from '../../ports'
import { browserError } from '../errors'
import { describeRef } from '../cdp/ax-format'
import { frameHolds, toCss, viewportOf, type Frame, type LayoutMetrics } from '../cdp/frames'
import { refPoint } from '../cdp/input-driver'
import { clipboardKey, parseKeys, type KeyStroke } from '../cdp/key-names'
import type { TabOp } from './chrome-tabs'
import { pointTo, unseen } from './chrome-pointer'

const MAX_WIDTH = 1280
const JPEG_QUALITY = 75
const WHEEL_STEP = 100

export type MouseButton = 'left' | 'right'

export async function screenshot(op: TabOp): Promise<{ image: AppToolImage; width: number; height: number }> {
  const metrics = await op.cdp.send<LayoutMetrics>('Page.getLayoutMetrics')
  const viewport = viewportOf(metrics, op.memo.navSeq)
  const dpr = await devicePixelRatio(op)
  const scale = Math.min(1, MAX_WIDTH / viewport.cssW) / dpr
  const clip = { x: viewport.scrollX, y: viewport.scrollY, width: viewport.cssW, height: viewport.cssH, scale }
  const shot = await unseen(op.cdp, () => op.cdp.send<{ data: string }>('Page.captureScreenshot', { format: 'jpeg', quality: JPEG_QUALITY, clip }))
  const size = jpegSize(Buffer.from(shot.data, 'base64')) ?? { width: Math.round(viewport.cssW * scale * dpr), height: Math.round(viewport.cssH * scale * dpr) }
  op.memo.frame = { ...viewport, imgW: size.width, imgH: size.height }
  return { image: { data: shot.data, mimeType: 'image/jpeg' }, ...size }
}

export async function targetPoint(op: TabOp, at: { ref?: string | undefined; coordinate?: Point | undefined }): Promise<{ point: Point; name: string }> {
  if (at.ref !== undefined) {
    const target = op.memo.refs.target(at.ref)
    const point = target && (await refPoint(op.cdp, target.backendNodeId))
    if (!target || !point) throw browserError.refNotFound(at.ref)
    return { point, name: describeRef(at.ref, target) }
  }
  const metrics = await op.cdp.send<LayoutMetrics>('Page.getLayoutMetrics')
  const now = viewportOf(metrics, op.memo.navSeq)
  if (at.coordinate === undefined) return { point: [now.cssW / 2, now.cssH / 2], name: 'the page' }
  const frame: Frame | undefined = op.memo.frame
  if (!frameHolds(frame, now)) throw browserError.needsScreenshot()
  const [x, y] = at.coordinate
  return { point: toCss(frame, at.coordinate), name: `(${Math.round(x)}, ${Math.round(y)})` }
}

export async function click(op: TabOp, [x, y]: Point, button: MouseButton, clickCount: number): Promise<void> {
  await pointTo(op, [x, y], true)
  await op.cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
  for (let n = 1; n <= clickCount; n++) {
    await op.cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button, clickCount: n })
    await op.cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button, clickCount: n })
  }
}

export async function hover(op: TabOp, [x, y]: Point): Promise<void> {
  await pointTo(op, [x, y], false)
  await op.cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
}

export async function scroll(op: TabOp, [x, y]: Point, direction: 'up' | 'down' | 'left' | 'right', amount: number): Promise<void> {
  await pointTo(op, [x, y], false)
  const step = amount * WHEEL_STEP
  const deltaX = direction === 'left' ? -step : direction === 'right' ? step : 0
  const deltaY = direction === 'up' ? -step : direction === 'down' ? step : 0
  await op.cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX, deltaY })
}

export async function typeText(op: TabOp, text: string): Promise<void> {
  await op.cdp.send('Input.insertText', { text })
}

export async function pressKeys(op: TabOp, keys: string): Promise<string | undefined> {
  const strokes = parseKeys(keys, process.platform)
  if (typeof strokes === 'string') return strokes
  if (strokes.some(clipboardKey)) return "Clipboard keys are off in the user's browser; type the text with the type action."
  for (const s of strokes) {
    const base = { key: domKey(s), code: s.code, modifiers: s.modifiers, windowsVirtualKeyCode: keyCode(s) }
    await op.cdp.send('Input.dispatchKeyEvent', {
      ...base,
      type: s.text === undefined ? 'rawKeyDown' : 'keyDown',
      ...(s.text === undefined ? {} : { text: s.text }),
      ...(s.command ? { commands: [s.command] } : {})
    })
    await op.cdp.send('Input.dispatchKeyEvent', { ...base, type: 'keyUp' })
  }
  return undefined
}

async function devicePixelRatio(op: TabOp): Promise<number> {
  const out = await op.cdp.send<{ result: { value?: unknown } }>('Runtime.evaluate', { expression: 'window.devicePixelRatio', returnByValue: true })
  const dpr = out.result.value
  return typeof dpr === 'number' && dpr > 0 ? dpr : 1
}

function domKey(s: KeyStroke): string {
  if (s.key.length === 1) return s.key
  return s.code === 'Space' ? ' ' : s.code || s.key
}

const NAMED_CODES: Readonly<Record<string, number>> = {
  Backspace: 8,
  Tab: 9,
  Enter: 13,
  Escape: 27,
  Space: 32,
  PageUp: 33,
  PageDown: 34,
  End: 35,
  Home: 36,
  ArrowLeft: 37,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowDown: 40,
  Insert: 45,
  Delete: 46
}

function keyCode(s: KeyStroke): number | undefined {
  const named = NAMED_CODES[s.code]
  if (named !== undefined) return named
  const f = /^F(\d+)$/.exec(s.code)?.[1]
  if (f) return 111 + Number(f)
  if (/^[a-z0-9]$/i.test(s.key)) return s.key.toUpperCase().charCodeAt(0)
  return undefined
}

export function jpegSize(buf: Buffer): { width: number; height: number } | undefined {
  let at = 2
  while (at + 9 < buf.length) {
    if (buf[at] !== 0xff) return undefined
    const marker = buf[at + 1] ?? 0
    if (marker >= 0xc0 && marker <= 0xc3) return { height: buf.readUInt16BE(at + 5), width: buf.readUInt16BE(at + 7) }
    at += 2 + buf.readUInt16BE(at + 2)
  }
  return undefined
}
