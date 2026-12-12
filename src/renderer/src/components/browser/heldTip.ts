// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BrowserPage } from '@shared/protocol'
import { zoomHolder } from '@shared/browser-zoom'
import { engineName as engineOf, type BrowserState } from './state/bound'
import { getT } from '../../i18n'

type HeldState = Pick<BrowserState, 'sessions' | 'browserPages'>

export function heldTip(s: HeldState, page: BrowserPage, opts: { forZoom?: boolean } = {}): string | null {
  if (page.control === 'agent') return getT()('files.browser.held.page', { engine: engineOf(s, page.sessionId) })
  if (!opts.forZoom) return null
  const project = s.sessions.find((x) => x.id === page.sessionId)?.projectPath
  const sameProject = Object.entries(s.browserPages)
    .filter(([sessionId]) => s.sessions.find((x) => x.id === sessionId)?.projectPath === project)
    .flatMap(([, pages]) => pages)
  const holder = zoomHolder(page.url, sameProject)
  return holder ? getT()('files.browser.held.site', { engine: engineOf(s, holder.sessionId) }) : null
}
