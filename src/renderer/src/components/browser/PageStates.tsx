// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BrowserPage } from '@shared/protocol'
import { engineName, useStore } from './state/bound'
import { addressParts } from './address'
import { useLastServed, useRunningPages } from './useRunningPages'
import { openOutside, opensOutside } from './openOutside'
import { useT } from '../../i18n'
import { richFormat } from '../../i18n/rich'
import { Button } from '../controls'

const NO_PAGES: BrowserPage[] = []

export function PageStates({ page, sessionId }: { page: BrowserPage | null; sessionId: string }): React.JSX.Element | null {
  const t = useT()
  const shows = page?.shows ?? { kind: 'new' as const }
  if (shows.kind === 'page') return null
  if (shows.kind === 'new') return <NewPage page={page} sessionId={sessionId} />
  if (shows.kind === 'unreachable' && page) return <Unreachable page={page} url={shows.url} />
  if (shows.kind === 'untrusted') return <Untrusted url={shows.url} />
  return (
    <Say title={t('files.browser.state.blocked.title')}>
      <p>{t('files.browser.state.blocked.body')}</p>
      {opensOutside(shows.url) && (
        <div className="acts">
          <Button variant="primary" onClick={() => openOutside(shows.url)}>
            {t('files.browser.openOutside')}
          </Button>
        </div>
      )}
    </Say>
  )
}

function Untrusted({ url }: { url: string }): React.JSX.Element {
  const t = useT()
  return (
    <Say title={t('files.browser.state.untrusted.title', { host: addressParts(url).host })}>
      <p>{t('files.browser.state.untrusted.body')}</p>
      <div className="acts">
        <Button variant="primary" onClick={() => openOutside(url)}>
          {t('files.browser.openOutside')}
        </Button>
      </div>
    </Say>
  )
}

function NewPage({ page, sessionId }: { page: BrowserPage | null; sessionId: string }): React.JSX.Element {
  const t = useT()
  const engine = useStore((s) => engineName(s, sessionId))
  const pages = useStore((s) => s.browserPages[sessionId]) ?? NO_PAGES
  const running = useRunningPages(sessionId, pages)
  const navigate = useStore((s) => s.navigateBrowser)
  const newPage = useStore((s) => s.newBrowserPage)
  const open = (url: string): void => {
    if (page) navigate(page.id, { url })
    else void newPage(sessionId, url)
  }
  return (
    <Say title={t('files.browser.state.new.title')}>
      <p>{t('files.browser.state.new.body', { engine })}</p>
      {running.length > 0 && (
        <div className="be-runs">
          <span className="k">{t('files.browser.running')}</span>
          {running.map((r) => (
            <button key={r.origin} className="be-run" onClick={() => open(r.url)}>
              <span className="h">{r.host}</span>
              <span className="by">{r.runName}</span>
            </button>
          ))}
        </div>
      )}
    </Say>
  )
}

function Unreachable({ page, url }: { page: BrowserPage; url: string }): React.JSX.Element {
  const t = useT()
  const navigate = useStore((s) => s.navigateBrowser)
  const runSmartRun = useStore((s) => s.runSmartRun)
  const run = useLastServed(page.sessionId, url)
  return (
    <Say title={t('files.browser.state.down.title', { host: addressParts(url).host })}>
      {run && (
        <p>{richFormat((m) => t('files.browser.state.down.lastRun', m), { name: <b>{run.name}</b> })}</p>
      )}
      <div className="acts">
        {run && run.status !== 'running' && (
          <Button variant="primary" onClick={() => runSmartRun(run.id)}>
            {t('files.browser.state.down.run', { name: run.name })}
          </Button>
        )}
        <Button onClick={() => navigate(page.id, 'reload')}>{t('files.browser.state.down.retry')}</Button>
      </div>
    </Say>
  )
}

function Say({ title, children }: { title: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="bw-say" role="status">
      <div className="col">
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  )
}
