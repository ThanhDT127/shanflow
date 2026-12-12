// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { BROWSER_VIEWPORTS, type BrowserPage, type BrowserViewportPreset } from '@shared/protocol'
import { useStore } from '../state/bound'
import { presetOf, sizeLabel } from '../PageSize'
import { Flyout } from './Flyout'
import { CheckGlyph } from './menuIcons'
import type { MessageKey } from '@shared/i18n'
import { useT } from '../../../i18n'

const PRESETS: { preset: BrowserViewportPreset; name: MessageKey }[] = [
  { preset: 'mobile', name: 'files.browser.device.phone' },
  { preset: 'tablet', name: 'files.browser.device.tablet' },
  { preset: 'desktop', name: 'files.browser.device.laptop' }
]

export function DeviceSizeFly(props: { page: BrowserPage; held: string | null; close: () => void }): React.JSX.Element {
  const { page, held, close } = props
  const t = useT()
  const setViewport = useStore((s) => s.setBrowserViewport)
  const { viewport } = page
  const current = viewport && presetOf(viewport)
  const pick = (preset: BrowserViewportPreset | null) => () => {
    close()
    setViewport(page.id, preset)
  }
  const key = PRESETS.find((p) => p.preset === current)?.name
  const name = !viewport ? t('files.image.fit') : key ? t(key) : t('files.browser.device.custom')
  return (
    <Flyout label={t('files.browser.device.label')} right={name} held={held}>
      <SizeItem label={t('files.browser.device.fitPanel')} checked={!viewport} onClick={pick(null)} />
      {PRESETS.map(({ preset, name: label }) => (
        <SizeItem key={preset} label={t(label)} size={sizeLabel(BROWSER_VIEWPORTS[preset])} checked={current === preset} onClick={pick(preset)} />
      ))}
      {viewport && !current && <SizeItem label={t('files.browser.device.custom')} size={sizeLabel(viewport)} checked onClick={close} />}
    </Flyout>
  )
}

function SizeItem(props: { label: string; size?: string; checked: boolean; onClick: () => void }): React.JSX.Element {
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
