// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { BROWSER_PAGE_LIMIT, type BrowserPage } from '@shared/protocol'
import { engineName, useStore } from './state/bound'
import { EqBars } from '../agents/bgGlyphs'
import { addressText, pageTitle } from './address'
import { useRunningPages } from './useRunningPages'
import { keyTip } from '../lib/chords'
import { useT } from '../../i18n'

export function PageList({
  sessionId,
  pages,
  selected
}: {
  sessionId: string
  pages: BrowserPage[]
  selected: string | null
}): React.JSX.Element {
  const t = useT()
  const show = useStore((s) => s.showBrowserPage)
  const close = useStore((s) => s.closeBrowserPage)
  const newPage = useStore((s) => s.newBrowserPage)
  const engine = useStore((s) => engineName(s, sessionId))
  const atLimit = pages.length >= BROWSER_PAGE_LIMIT
  return (
    <nav className="bw-list" aria-label={t('files.browser.list.label')}>
      <div className="pl-k">{t('files.browser.list.open')}</div>
      {pages.length === 0 && (
        <div className="pl-none">{t('files.browser.list.none', { engine })}</div>
      )}
      {pages.map((p) => (
        <div
          key={p.id}
          className={`pl-row${p.id === selected ? ' on' : ''}`}
          role="button"
          tabIndex={0}
          onClick={() => show(sessionId, p.id)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') show(sessionId, p.id)
          }}
        >
          <span className="mk" data-tip={p.control === 'agent' ? t('files.browser.held.page', { engine }) : undefined}>
            {p.control === 'agent' && <EqBars />}
          </span>
          <span className="t">{pageTitle(p)}</span>
          <span className="a">{addressText(p.url)}</span>
          <button
            className="tx"
            data-tip={t('files.browser.list.closePage.tip')}
            aria-label={t('files.browser.list.closePage.label')}
            onClick={(e) => {
              e.stopPropagation()
              close(p.id)
            }}
          >
            <svg viewBox="0 0 10 10">
              <path d="M2 2l6 6M8 2L2 8" />
            </svg>
          </button>
        </div>
      ))}
      <button
        className="pl-new"
        disabled={atLimit}
        {...(atLimit ? {} : { 'data-tip': t('files.browser.newPage'), ...keyTip('newInPanel') })}
        onClick={() => void newPage(sessionId)}
      >
        <span className="np">＋</span>{t('files.browser.newPage')}
      </button>
      <RunningGroup sessionId={sessionId} pages={pages} disabled={atLimit} />
    </nav>
  )
}

function RunningGroup({
  sessionId,
  pages,
  disabled
}: {
  sessionId: string
  pages: BrowserPage[]
  disabled: boolean
}): React.JSX.Element | null {
  const t = useT()
  const running = useRunningPages(sessionId, pages)
  const newPage = useStore((s) => s.newBrowserPage)
  if (running.length === 0) return null
  return (
    <>
      <div className="pl-k">{t('files.browser.running')}</div>
      {running.map((r) => (
        <button
          key={r.origin}
          className="pl-row run"
          data-tip={t('files.browser.openHost', { host: r.host })}
          disabled={disabled}
          onClick={() => void newPage(sessionId, r.url)}
        >
          <span className="mk" />
          <span className="a">{r.host}</span>
          <span className="by">{r.runName}</span>
        </button>
      ))}
    </>
  )
}
