// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import { PSEUDO_LOCALE, type LanguagePref } from '@shared/i18n'
import { refreshLocale, useT } from '../../i18n'
import { trace } from '../lib/trace'
import { SettingRow } from './controls'
import { Segmented } from '../controls'

const api = window.api
const log = trace('settings')

const AUTONYMS: { value: LanguagePref; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'vi', label: 'Tiếng Việt' },
  ...(import.meta.env.DEV ? [{ value: PSEUDO_LOCALE, label: 'Pseudo (en-XA)' }] : [])
]

export function LanguageRow() {
  const t = useT()
  const [pref, setPref] = useState<LanguagePref>('system')
  useEffect(() => {
    api.getSettings().then((s) => setPref(s.language ?? 'system'))
  }, [])
  const change = (next: LanguagePref): void => {
    log('write', { scope: 'app', key: 'language', value: next })
    setPref(next)
    void api.saveSettings({ language: next }).then(refreshLocale)
  }
  const label = t('settings.language.label')
  return (
    <SettingRow label={label} teach={t('settings.language.teach')}>
      <Segmented
        ariaLabel={label}
        options={[{ value: 'system', label: t('settings.language.system') }, ...AUTONYMS]}
        value={pref}
        onChange={change}
      />
    </SettingRow>
  )
}
