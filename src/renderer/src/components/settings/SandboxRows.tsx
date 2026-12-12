// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { SandboxEdit, SandboxMode, SandboxState } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { trace } from '../lib/trace'
import { SettingRow } from './controls'
import { Select, Switch } from '../controls'
import { opt } from '../../i18n/lazy'

const api = window.api
const log = trace('settings')

const MODES: { value: SandboxMode; label: string }[] = [
  opt('disabled', 'settings.off'),
  opt('regular', 'settings.on'),
  opt('auto-allow', 'settings.sandbox.autoAllow')
]

export function SandboxRows({ projectId }: { projectId: string }) {
  const [box, setBox] = useState<SandboxState | null>(null)
  const t = useT()
  useEffect(() => {
    let live = true
    void api.getSandboxSettings(projectId).then((s) => live && setBox(s))
    return () => {
      live = false
    }
  }, [projectId])
  if (!box) return null

  const edit = (e: SandboxEdit): void => {
    log('write', { scope: 'project', key: 'sandbox', ...e })
    api.setSandboxSettings(projectId, e).then(setBox, () => useStore.getState().flashHint(t('settings.sandbox.unsaved'), 4000))
  }
  const on = box.mode !== 'disabled'
  const note = box.locked ? t('settings.sandbox.locked') : box.mode === 'auto-allow' ? t('settings.sandbox.auto') : undefined
  return (
    <>
      <SettingRow label={t('settings.sandbox.label')} teach={t('settings.sandbox.teach')} {...(note ? { consq: note } : {})}>
        <Select
          className="cascade-pick"
          ariaLabel={t('settings.sandbox.label')}
          value={box.mode}
          disabled={box.locked}
          options={MODES}
          onChange={(v) => edit({ mode: v as SandboxMode })}
        />
      </SettingRow>
      {on && (
        <SettingRow label={t('settings.sandbox.fallback')} teach={t('settings.sandbox.fallbackTeach')}>
          <Switch ariaLabel={t('settings.sandbox.fallback')} on={box.fallback} disabled={box.locked} onChange={(v) => edit({ fallback: v })} />
        </SettingRow>
      )}
      {on && box.excluded.length > 0 && (
        <SettingRow label={t('settings.sandbox.excluded')} teach={t('settings.sandbox.excludedTeach')} consq={box.excluded.join(', ')} />
      )}
    </>
  )
}
