// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ThemePref } from '@shared/protocol'
import { useStore } from '../../store'
import { Gear, HalfLitGlyph, Moon, Sun } from '../icons'
import { THEMES } from '../settings/options'
import { keyTip } from '../lib/chords'
import { Profiles } from './Profiles'
import { SelectionBar } from './SelectionBar'
import { selectedRows } from '../../store/slices/row-select'
import { useT } from '../../i18n'

const CYCLE: readonly ThemePref[] = ['system', 'dark', 'light']
const THEME_ICON = { system: HalfLitGlyph, dark: Moon, light: Sun }
const themeName = (p: ThemePref): string => THEMES.find((t) => t.value === p)!.label

export function AccountFoot(): React.JSX.Element {
  const pref = useStore((s) => s.themePref)
  const setThemePref = useStore((s) => s.setThemePref)
  const openSettings = useStore((s) => s.openSettings)
  const next = CYCLE[(CYCLE.indexOf(pref) + 1) % CYCLE.length]!
  const Icon = THEME_ICON[pref]
  const t = useT()
  const picked = useStore((s) => selectedRows(s).length)
  if (picked > 1)
    return (
      <div className="sb-foot">
        <SelectionBar count={picked} />
      </div>
    )

  return (
    <div className="sb-foot">
      <Profiles />
      <div className="sb-acts no-drag">
        <button
          className="theme-flip"
          aria-label={t('chrome.theme.label', { current: themeName(pref), next: themeName(next) })}
          data-tip={t('chrome.theme.switchTo', { next: themeName(next).toLowerCase() })}
          onClick={() => setThemePref(next)}
        >
          <Icon />
        </button>
        <button className="gear" aria-label={t('chrome.palette.settings')} data-tip={t('chrome.palette.settings')} {...keyTip('settings')} onClick={() => openSettings()}>
          <Gear />
        </button>
      </div>
    </div>
  )
}
