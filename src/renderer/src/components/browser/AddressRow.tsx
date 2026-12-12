// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { BrowserPage } from '@shared/protocol'
import { useStore } from './state/bound'
import { addressParts } from './address'
import { AddressEdit } from './AddressEdit'
import { AnnotateButton } from './annotate/AnnotateButton'
import { heldTip } from './heldTip'
import type { Size } from './hostLayout'
import { PageMenu } from './PageMenu'
import { SizeChip } from './PageSize'
import { keyTip } from '../lib/chords'
import { useT } from '../../i18n'

let focusedSeq = 0

export function AddressRow({ page, slot }: { page: BrowserPage; slot: Size | null }): React.JSX.Element {
  const t = useT()
  const navigate = useStore((s) => s.navigateBrowser)
  const seq = useStore((s) => s.browserAddressSeq)
  const [editing, setEditing] = useState<string | null>(null)
  useEffect(() => {
    if (seq <= focusedSeq) return
    focusedSeq = seq
    setEditing(page.url)
  }, [seq, page.url])
  const chip = page.viewport && <SizeChip page={page} viewport={page.viewport} slot={slot} />
  return (
    <div className="bw-addr">
      <button className="ico-btn" data-tip={t('common.back')} {...keyTip('browserBack')} aria-label={t('common.back')} disabled={!page.canGoBack} onClick={() => navigate(page.id, 'back')}>
        <svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6" /></svg>
      </button>
      <button className="ico-btn" data-tip={t('files.browser.forward')} {...keyTip('browserForward')} aria-label={t('files.browser.forward')} disabled={!page.canGoForward} onClick={() => navigate(page.id, 'forward')}>
        <svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6" /></svg>
      </button>
      {page.loading ? (
        <button className="ico-btn" data-tip={t('files.browser.stopLoading')} aria-label={t('files.browser.stopLoading')} onClick={() => navigate(page.id, 'stop')}>
          <svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" /></svg>
        </button>
      ) : (
        <button className="ico-btn" data-tip={t('files.browser.reload')} {...keyTip('browserReload')} aria-label={t('files.browser.reload')} onClick={() => navigate(page.id, 'reload')}>
          <svg viewBox="0 0 24 24">
            <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
            <path d="M21 3v5h-5" />
          </svg>
        </button>
      )}
      {editing === null ? (
        <Address url={page.url} chip={chip} zoom={<ZoomChip page={page} />} onEdit={() => setEditing(page.url)} />
      ) : (
        <AddressEdit
          page={page}
          initial={editing}
          onDone={(to) => {
            setEditing(null)
            if (to) navigate(page.id, { url: to })
          }}
        />
      )}
      <AnnotateButton page={page} />
      <PageMenu page={page} />
      {page.loading && <span className="bw-loading" aria-hidden="true" />}
    </div>
  )
}

function Address(props: { url: string; chip: React.ReactNode; zoom: React.ReactNode; onEdit: () => void }): React.JSX.Element {
  const { url, chip, zoom, onEdit } = props
  const t = useT()
  const { host, path } = addressParts(url)
  return (
    <div
      className={`bw-url${url ? '' : ' empty'}`}
      role="textbox"
      tabIndex={0}
      data-tip={t('files.browser.address')}
      {...keyTip('rail.browser')}
      onClick={onEdit}
      onFocus={(e) => e.target === e.currentTarget && onEdit()}
    >
      <span className="hp">
        <span className="h">{url ? host : t('files.browser.enterAddress')}</span>
        <span className="p">{path}</span>
      </span>
      {chip}
      {zoom}
    </div>
  )
}

function ZoomChip({ page }: { page: BrowserPage }): React.JSX.Element | null {
  const t = useT()
  const zoomBrowser = useStore((s) => s.zoomBrowser)
  const held = useStore((s) => heldTip(s, page, { forZoom: true }))
  const pct = Math.round(page.zoom * 100)
  if (pct === 100) return null
  return (
    <button
      className="bw-chip zoom"
      data-tip={held ?? t('files.zoom.reset')}
      {...keyTip('zoomReset')}
      aria-label={t('files.browser.zoomChip', { pct })}
      aria-disabled={held ? true : undefined}
      onClick={(e) => {
        e.stopPropagation()
        if (!held) zoomBrowser(page.id, 'reset')
      }}
    >
      {pct}%
    </button>
  )
}
