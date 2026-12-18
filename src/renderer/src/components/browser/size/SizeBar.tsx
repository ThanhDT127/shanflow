// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'
import { BROWSER_VIEWPORTS, type BrowserPage, type BrowserViewport } from '@shared/protocol'
import { engineName, useStore } from '../state/bound'
import { useDismiss } from '../../lib/overlay/useDismiss'
import { sizeLabel, SizeItem } from '../menu/DeviceSizeFly'
import type { Size } from '../hostLayout'
import { SizeField } from './SizeField'
import { DEVICES, deviceName, fitScale, frameSize } from './sizing'
import { useT } from '../../../i18n'

export function SizeBar({ page, slot }: { page: BrowserPage; slot: Size | null }): React.JSX.Element | null {
  const t = useT()
  const setViewport = useStore((s) => s.setBrowserViewport)
  const engine = useStore((s) => engineName(s, page.sessionId))
  const v = page.viewport
  if (!v) return null
  const held = page.control === 'agent'
  const heldTip = held ? t('files.browser.held.window', { engine }) : null
  const { width, height } = frameSize(page, v, slot)
  const scale = fitScale(page, v, slot)
  const set = (to: BrowserViewport | null): void => {
    if (!held) setViewport(page.id, to)
  }
  return (
    <div className="bw-size" role="toolbar" aria-label={t('files.browser.device.label')}>
      <DevicePicker page={page} v={v} frame={{ width, height }} heldTip={heldTip} />
      <SizeField label={t('files.browser.size.width')} tip={heldTip ?? t('files.browser.size.width')} held={held} value={width} onSet={(n) => set({ width: n, height })} />
      <span className="sz-x" aria-hidden="true">
        ×
      </span>
      <SizeField label={t('files.browser.size.height')} tip={heldTip ?? t('files.browser.size.height')} held={held} value={height} onSet={(n) => set({ width, height: n })} />
      {scale < 1 && <span className="sz-pct">{Math.round(scale * 100)}%</span>}
      <button
        className="ico-btn"
        data-tip={heldTip ?? t('files.browser.size.rotate')}
        aria-label={t('files.browser.size.rotate')}
        aria-disabled={held || undefined}
        onClick={() => set({ width: height, height: width, ...(v.preset ? { preset: v.preset } : {}) })}
      >
        <svg viewBox="0 0 24 24">
          <rect x="10" y="2.5" width="10" height="16" rx="2" />
          <path d="M14 21.5H9.5a5 5 0 0 1-5-5V12" />
          <path d="m2 14.5 2.5-2.5 2.5 2.5" />
        </svg>
      </button>
      <button
        className="ico-btn sz-fit"
        data-tip={heldTip ?? t('files.browser.device.fitPanel')}
        aria-label={t('files.browser.device.fitPanel')}
        aria-disabled={held || undefined}
        onClick={() => set(null)}
      >
        <svg viewBox="0 0 24 24">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}

function DevicePicker(props: { page: BrowserPage; v: BrowserViewport; frame: Size; heldTip: string | null }): React.JSX.Element {
  const { page, v, frame, heldTip } = props
  const t = useT()
  const setViewport = useStore((s) => s.setBrowserViewport)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useDismiss(open, ref, () => setOpen(false))
  const pick = (to: BrowserViewport) => () => {
    setOpen(false)
    setViewport(page.id, to)
  }
  return (
    <div className={`sz-dev${open ? ' open' : ''}`} ref={ref}>
      <button
        className="sz-pick"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-disabled={heldTip ? true : undefined}
        data-tip={heldTip ?? t('files.browser.device.label')}
        onClick={() => !heldTip && setOpen(!open)}
      >
        <span>{t(deviceName(v))}</span>
        <svg viewBox="0 0 10 10">
          <path d="M2.5 4l2.5 2.5L7.5 4" />
        </svg>
      </button>
      {open && (
        <div className="bw-menu" role="menu">
          <SizeItem label={t('files.browser.device.responsive')} checked={!v.preset} onClick={pick(frame)} />
          <hr />
          {DEVICES.map(({ preset, name }) => (
            <SizeItem key={preset} label={t(name)} size={sizeLabel(BROWSER_VIEWPORTS[preset])} checked={v.preset === preset} onClick={pick({ ...BROWSER_VIEWPORTS[preset], preset })} />
          ))}
        </div>
      )}
    </div>
  )
}
