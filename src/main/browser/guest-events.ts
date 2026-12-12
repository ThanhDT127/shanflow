// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BrowserPage } from '@shared/protocol'
import type { PagePatch } from './page-book'

export type GuestEvent =
  | { kind: 'navigated'; url: string; back: boolean; fwd: boolean; inPage?: true }
  | { kind: 'synced'; url: string; title: string; loading: boolean; back: boolean; fwd: boolean }
  | { kind: 'title'; title: string }
  | { kind: 'loading'; loading: boolean }
  | { kind: 'failed'; url: string; code: number; reason: string }
  | { kind: 'refused'; url: string }
  | { kind: 'popup'; url: string }
  | { kind: 'zoom'; zoom: number }
  | { kind: 'gone' }

const ERR_ABORTED = -3
const ZOOM_EPSILON = 0.001

const isCertError = (code: number): boolean => code <= -200 && code > -300

export function applyGuestEvent(page: BrowserPage, ev: GuestEvent): PagePatch | undefined {
  switch (ev.kind) {
    case 'navigated':
      return { ...arrivedAt(ev.url), canGoBack: ev.back, canGoForward: ev.fwd }
    case 'synced':
      return { ...arrivedAt(ev.url), title: ev.title, loading: ev.loading, canGoBack: ev.back, canGoForward: ev.fwd }
    case 'title':
      return { title: ev.title }
    case 'loading':
      return { loading: ev.loading }
    case 'failed':
      if (ev.code === ERR_ABORTED) return undefined
      return { loading: false, shows: { kind: isCertError(ev.code) ? 'untrusted' : 'unreachable', url: ev.url } }
    case 'refused':
      return page.control === 'agent' ? undefined : { shows: { kind: 'refused', url: ev.url } }
    case 'popup':
      return undefined
    case 'zoom':
      return Math.abs(page.zoom - ev.zoom) < ZOOM_EPSILON ? undefined : { zoom: ev.zoom }
    case 'gone':
      return { loading: false }
  }
}

function arrivedAt(url: string): PagePatch {
  if (url === '' || url === 'about:blank') return {}
  return { url, shows: { kind: 'page' } }
}
