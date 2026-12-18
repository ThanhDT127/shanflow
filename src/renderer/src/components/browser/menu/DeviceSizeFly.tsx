// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { BROWSER_VIEWPORTS, type BrowserPage, type BrowserSizeChoice } from '@shared/protocol'
import { useStore } from '../state/bound'
import { DEVICES, deviceName, responsiveFrom } from '../size/sizing'
import { Flyout } from './Flyout'
import { CheckGlyph } from './menuIcons'
import { useT } from '../../../i18n'

export function DeviceSizeFly(props: { page: BrowserPage; held: string | null; close: () => void }): React.JSX.Element {
  const { page, held, close } = props
  const t = useT()
  const setViewport = useStore((s) => s.setBrowserViewport)
  const { viewport } = page
  const pick = (size: () => BrowserSizeChoice) => () => {
    close()
    setViewport(page.id, size())
  }
  const name = viewport ? t(deviceName(viewport)) : t('files.image.fit')
  return (
    <Flyout label={t('files.browser.device.label')} right={name} held={held}>
      <SizeItem label={t('files.browser.device.fitPanel')} checked={!viewport} onClick={pick(() => null)} />
      <SizeItem label={t('files.browser.device.responsive')} checked={!!viewport && !viewport.preset} onClick={pick(() => responsiveFrom(page))} />
      {DEVICES.map(({ preset, name: label }) => (
        <SizeItem key={preset} label={t(label)} size={sizeLabel(BROWSER_VIEWPORTS[preset])} checked={viewport?.preset === preset} onClick={pick(() => preset)} />
      ))}
    </Flyout>
  )
}

export function SizeItem(props: { label: string; size?: string; checked: boolean; onClick: () => void }): React.JSX.Element {
  const { label, size, checked, onClick } = props
  return (
    <button className={`mi${checked ? ' cur' : ''}`} role="menuitemradio" aria-checked={checked} onClick={onClick}>
      <span className="ck">
        <CheckGlyph />
      </span>
      {label}
      {size && <span className="r">{size}</span>}
    </button>
  )
}

export function sizeLabel(v: { width: number; height: number }): string {
  return `${v.width} × ${v.height}`
}
