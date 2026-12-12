// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BrowserPage, BrowserZoomStep } from '@shared/protocol'
import { useStore } from './state/bound'
import { heldTip } from './heldTip'
import { keyTip } from '../lib/chords'
import { useT } from '../../i18n'

export function ZoomStepper({ page }: { page: BrowserPage }): React.JSX.Element {
  const t = useT()
  const held = useStore((s) => heldTip(s, page, { forZoom: true }))
  const zoom = useStore((s) => s.zoomBrowser)
  const step = (to: BrowserZoomStep) => () => {
    if (!held) zoom(page.id, to)
  }
  const off = held ? true : undefined
  return (
    <div className="mi mz" role="group" aria-label={t('files.browser.zoom')} aria-disabled={off}>
      {t('files.browser.zoom')}
      <span className="stp">
        <button aria-label={t('files.zoom.out')} data-tip={held ?? t('files.zoom.out')} {...keyTip('zoomOut')} aria-disabled={off} onClick={step('out')}>
          <svg viewBox="0 0 10 10" strokeWidth="1.5" aria-hidden="true">
            <path d="M2 5h6" />
          </svg>
        </button>
        <button className="rd" data-tip={held ?? t('files.zoom.reset')} {...keyTip('zoomReset')} aria-disabled={off} onClick={step('reset')}>
          {Math.round(page.zoom * 100)}%
        </button>
        <button aria-label={t('files.zoom.in')} data-tip={held ?? t('files.zoom.in')} {...keyTip('zoomIn')} aria-disabled={off} onClick={step('in')}>
          <svg viewBox="0 0 10 10" strokeWidth="1.5" aria-hidden="true">
            <path d="M2 5h6M5 2v6" />
          </svg>
        </button>
      </span>
    </div>
  )
}
