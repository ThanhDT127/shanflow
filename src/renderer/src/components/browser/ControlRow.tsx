// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BrowserPage } from '@shared/protocol'
import { browserHost, engineName, useStore } from './state/bound'
import { useT } from '../../i18n'

export function ControlRow({ page }: { page: BrowserPage }): React.JSX.Element | null {
  const t = useT()
  const engine = useStore((s) => engineName(s, page.sessionId))
  const takeOver = useStore((s) => s.takeOverBrowser)
  if (page.control === 'none') return null
  if (page.control === 'user')
    return (
      <div className="bw-ctl" role="status">
        <span className="mk">
          <HandGlyph />
        </span>
        <span className="bw-ctl-say">{t('files.browser.control.tookOver', { engine })}</span>
      </div>
    )
  return (
    <div className="bw-ctl" role="status">
      <span className="bw-ctl-say">{t('files.browser.held.page', { engine })}</span>
      <span className="acts">
        <button
          className="bw-ctl-btn"
          onClick={() => takeOver(page.id)}
        >
          {t('files.browser.control.takeOver')}
        </button>
        <button className="bw-ctl-btn" onClick={() => browserHost().stop(page.sessionId)}>
          {t('common.stop')}
        </button>
      </span>
    </div>
  )
}

function HandGlyph(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2" />
      <path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2" />
      <path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8" />
      <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
    </svg>
  )
}
