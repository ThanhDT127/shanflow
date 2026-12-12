// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import { useT } from '../../i18n'
import { trace } from '../lib/trace'
import { SettingRow } from './controls'
import { Switch } from '../controls'

const api = window.api
const log = trace('settings')

export function ComputerUseRow() {
  const t = useT()
  const [on, setOn] = useState(false)
  useEffect(() => {
    api.getSettings().then((s) => setOn(s.computerUse === 'on'))
  }, [])
  if (api.platform === 'linux') return null
  const change = (next: boolean): void => {
    log('write', { scope: 'app', key: 'computerUse', value: next })
    setOn(next)
    void api.saveSettings({ computerUse: next ? 'on' : 'off' })
  }
  return (
    <SettingRow label={t('settings.computerUse.label')} teach={t('settings.computerUse.teach')}>
      <Switch ariaLabel={t('settings.computerUse.label')} on={on} risk onChange={change} />
    </SettingRow>
  )
}
