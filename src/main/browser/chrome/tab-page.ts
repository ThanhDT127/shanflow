// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BrowserViewport } from '@shared/protocol'
import type { ConsoleQuery, RequestQuery } from '../../ports'
import { BrowserToolError, browserError } from '../errors'
import { isLocalOrigin, isLoopbackUrl, parseUrl } from '../local-page'
import { currentViewport } from '../cdp/capture'
import { formatConsole, objectsToRead } from '../cdp/console-format'
import { uploadFiles } from '../cdp/file-upload'
import { unlessRefused } from '../cdp/lease'
import { replayConsole } from '../cdp/page-console'
import { runScript, type LocalDocument } from '../cdp/script'
import type { PageOp } from '../control/page-op'
import type { CdpChannel } from '../guest-driver'
import { formatRequests } from '../net/network-format'
import { click } from './chrome-input'
import type { ChromeTabs, TabOp } from './chrome-tabs'

const WEB = new Set(['http:', 'https:'])

export function isLocalPage(url: string): boolean {
  return WEB.has(parseUrl(url)?.protocol ?? '') && isLoopbackUrl(url)
}

export function originOf(url: string): string {
  const origin = parseUrl(url)?.origin
  return origin && origin !== 'null' ? origin : 'this page'
}

const localDocument: LocalDocument = (origin, frameUrl) => (origin === '://' ? isLocalPage(frameUrl) : isLocalOrigin(origin))

export function runTabScript(op: TabOp, code: string): Promise<string> {
  return runScript(pageOp(op), code, localDocument)
}

export async function uploadToTab(op: TabOp, ref: string, paths: readonly string[]): Promise<string> {
  await op.cdp.send('Page.setInterceptFileChooserDialog', { enabled: true })
  try {
    return await uploadFiles(pageOp(op), ref, paths)
  } catch (e) {
    if (e instanceof BrowserToolError && e.message.endsWith('refused the files.')) {
      throw browserError.badInput(`${e.message} Ask the user to turn on "Allow access to file URLs" in the ShanFlow extension's details, then try again.`)
    }
    throw e
  } finally {
    await unlessRefused(op.cdp.send('Page.setInterceptFileChooserDialog', { enabled: false }))
  }
}

export async function readTabConsole(op: TabOp, q: ConsoleQuery): Promise<string> {
  const { entries, props } = await replayConsole(op.cdp, channelOf(op), (all) => objectsToRead(all, q.onlyErrors))
  return formatConsole(entries, props, q, pageOf(op))
}

export function readTabRequests(tabs: ChromeTabs, op: TabOp, q: RequestQuery): string {
  const usable = (url: string): boolean => tabs.usable(op.sessionId, op.tab, url)
  const rows = tabs.network.rows(op.tab.id).filter((r) => usable(r.url.replace(/^ws(s?):/i, 'http$1:')))
  return formatRequests(rows, q, pageOf(op), usable)
}

export async function resizeTab(op: TabOp, to: BrowserViewport | null): Promise<string> {
  if (to) await op.cdp.send('Emulation.setDeviceMetricsOverride', { width: to.width, height: to.height ?? 0, deviceScaleFactor: 0, mobile: false })
  else await op.cdp.send('Emulation.clearDeviceMetricsOverride')
  const now = await currentViewport(op.cdp, op.memo.navSeq)
  const size = `${Math.round(now.cssW)}×${Math.round(now.cssH)}`
  if (!to) return `Tab ${op.tab.id} fits its window again, ${size}.`
  return `Tab ${op.tab.id}'s viewport is ${size}${to.preset ? ` (${to.preset})` : ''}. Take a screenshot to see it.`
}

const pageOf = (op: TabOp): { id: string; url: string } => ({ id: `tab ${op.tab.id}`, url: op.tab.url })

function channelOf(op: TabOp): CdpChannel {
  return { attach: () => {}, detach: () => {}, attachedNow: () => true, send: (method, params) => op.cdp.send(method, params), onEvent: op.on }
}

function pageOp(op: TabOp): PageOp {
  const view = {
    page: pageOf(op),
    handle: { cdp: channelOf(op) },
    cdp: op.cdp,
    memo: op.memo,
    signal: op.signal,
    input: { click: (point: [number, number], how: { button: 'left' | 'right'; count: number }) => click(op, point, how.button, how.count) }
  }
  return view as unknown as PageOp
}
