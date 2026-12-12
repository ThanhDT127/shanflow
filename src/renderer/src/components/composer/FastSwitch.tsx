// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../store'
import { fastOffered, fastOn, toggleFast } from './fast-mode'
import { useT } from '../../i18n'
import { SwitchMark } from '../controls'

export function FastSwitch() {
  const t = useT()
  const offered = useStore(fastOffered)
  const on = useStore(fastOn)
  if (!offered) return null
  return (
    <button
      type="button"
      role="menuitemcheckbox"
      aria-checked={on}
      className="model-option fast-opt"
      onClick={() => toggleFast(useStore.getState())}
    >
      <span className="model-name">{t('composer.fast')}</span>
      <SwitchMark on={on} mini />
    </button>
  )
}

export function FastMark() {
  const t = useT()
  const shown = useStore((s) => fastOn(s) && fastOffered(s))
  if (!shown) return null
  return (
    <svg className="fast-mark" viewBox="0 0 10 10" fill="currentColor" aria-label={t('composer.fast')} role="img" data-tip={t('composer.fast')}>
      <path d="M6 0.5 1.5 5.8h3L4 9.5l4.5-5.3h-3z" />
    </svg>
  )
}
