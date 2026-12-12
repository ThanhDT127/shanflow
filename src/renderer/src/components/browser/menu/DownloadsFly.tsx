// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BrowserDownload } from '@shared/protocol'
import { useStore } from '../state/bound'
import { formatBytes } from '../../lib/FileChip'
import { Flyout } from './Flyout'
import { CloseGlyph, FileGlyph, FolderGlyph } from './menuIcons'
import { whenLabel } from './when'
import { Facts } from '../../lib/FactDot'
import { getT, useT } from '../../../i18n'

const NONE: BrowserDownload[] = []

export const showLabel = (): string => getT()(window.api.platform === 'win32' ? 'files.browser.download.showInFolder' : 'files.menu.showInFinder')

export function DownloadsFly({ sessionId }: { sessionId: string }): React.JSX.Element {
  const t = useT()
  const downloads = useStore((s) => s.browserDownloads[sessionId] ?? NONE)
  return (
    <Flyout label={t('files.browser.menu.downloads')} list>
      {downloads.length > 0 ? downloads.map((d) => <DownloadRow key={d.id} d={d} />) : <div className="none">{t('files.browser.menu.noneYet')}</div>}
    </Flyout>
  )
}

export function downloadMeta(d: BrowserDownload, now: number): string {
  const size = d.state === 'failed' ? getT()('files.browser.download.failed') : formatBytes(d.total || d.received)
  return [size, d.site, whenLabel(d.at, now)].filter(Boolean).join(' · ')
}

export function progressPct(d: BrowserDownload): number {
  return d.total > 0 ? Math.min(100, (d.received / d.total) * 100) : 0
}

function DownloadRow({ d }: { d: BrowserDownload }): React.JSX.Element {
  const t = useT()
  const cancel = useStore((s) => s.cancelBrowserDownload)
  const show = useStore((s) => s.showBrowserDownload)
  const arriving = d.state === 'progress'
  return (
    <div className="mi li">
      <span className="gi">
        <FileGlyph />
      </span>
      <span className="tx">
        <span className="a">{d.name}</span>
        {arriving ? (
          <span className="bar">
            <i style={{ width: `${progressPct(d)}%` }} />
          </span>
        ) : (
          <span className="b">
            <Facts text={downloadMeta(d, Date.now())} />
          </span>
        )}
      </span>
      {arriving && (
        <button className="act" data-tip={t('files.browser.download.cancel')} aria-label={t('files.browser.download.cancel')} onClick={() => cancel(d.id)}>
          <CloseGlyph />
        </button>
      )}
      {d.state === 'done' && (
        <button className="act" data-tip={`${showLabel()}\n${d.path}`} aria-label={showLabel()} onClick={() => show(d.id)}>
          <FolderGlyph />
        </button>
      )}
    </div>
  )
}
