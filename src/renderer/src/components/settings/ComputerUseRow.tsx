// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import { useT } from '../../i18n'
import { trace } from '../lib/trace'
import { Switch } from '../controls'
import { PermRow } from './perm/PermParts'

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
    <PermRow title={t('settings.computerUse.label')} sub={t('settings.perm.computerUse')} sep>
      <Switch ariaLabel={t('settings.computerUse.label')} on={on} risk onChange={change} />
    </PermRow>
  )
}
