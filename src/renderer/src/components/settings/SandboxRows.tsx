// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { SandboxEdit, SandboxMode, SandboxState } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { trace } from '../lib/trace'
import { Segmented, Switch } from '../controls'
import { opt } from '../../i18n/lazy'
import { PermBox, PermRow } from './perm/PermParts'

const api = window.api
const log = trace('settings')

const MODES: { value: SandboxMode; label: string }[] = [
  opt('disabled', 'settings.off'),
  opt('regular', 'settings.on'),
  opt('auto-allow', 'settings.perm.sandbox.unasked')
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
  const sub = box.locked ? t('settings.sandbox.locked') : box.mode === 'auto-allow' ? t('settings.sandbox.auto') : t('settings.perm.sandbox.sub')
  return (
    <PermBox>
      <PermRow title={t('settings.sandbox.label')} sub={sub}>
        <Segmented
          ariaLabel={t('settings.sandbox.label')}
          options={MODES.map((o) => ({ ...o, disabled: box.locked }))}
          value={box.mode}
          onChange={(v) => edit({ mode: v })}
        />
      </PermRow>
      {on && (
        <PermRow title={t('settings.perm.sandbox.fallback')} sub={t('settings.perm.sandbox.fallbackSub')} sep>
          <Switch ariaLabel={t('settings.perm.sandbox.fallback')} on={box.fallback} disabled={box.locked} onChange={(v) => edit({ fallback: v })} />
        </PermRow>
      )}
      {on && box.excluded.length > 0 && <PermRow title={t('settings.perm.sandbox.excluded')} sub={box.excluded.join(', ')} sep />}
    </PermBox>
  )
}
