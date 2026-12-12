// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PermissionMode } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { codexOffered } from '../composer/engine-models'
import { trace } from '../lib/trace'
import { CascadeNote, SetGroup, SettingRow } from './controls'
import { Segmented } from '../controls'
import { ComputerUseRow } from './ComputerUseRow'
import { richT } from '../../i18n/rich'
import { opt } from '../../i18n/lazy'

const log = trace('settings')

const MODE_SEG: { value: PermissionMode; label: string }[] = [
  opt('default', 'settings.modeShort.default'),
  opt('acceptEdits', 'settings.modeShort.acceptEdits'),
  opt('plan', 'settings.modeShort.plan'),
  opt('auto', 'settings.modeShort.auto'),
  opt('bypass', 'settings.modeShort.bypass')
]

export function PermissionsPanel() {
  const mode = useStore((s) => s.permissionMode)
  const setMode = useStore((s) => s.setPermissionMode)
  const codex = useStore(codexOffered)
  const t = useT()

  return (
    <>
      <SettingRow
        label={t('settings.permissions.mode.label')}
        teach={t(codex ? 'settings.permissions.mode.teachCodex' : 'settings.permissions.mode.teach')}
        consq={t('settings.permissions.mode.consq')}
      >
        <Segmented
          ariaLabel={t('settings.permissions.mode.label')}
          options={MODE_SEG}
          value={mode}
          onChange={(v) => {
            log('write', { scope: 'app', key: 'permissionMode', value: v })
            setMode(v)
          }}
        />
      </SettingRow>

      <ComputerUseRow />

      <SetGroup label={t('settings.permissions.always.group')}>
        <SettingRow label={t('settings.permissions.always.sends')} teach={t('settings.permissions.always.sendsTeach')}>
          <span className="prov-state">{t('settings.permissions.always.unlessTrusted')}</span>
        </SettingRow>
        <SettingRow label={t('settings.permissions.always.destructive')} teach={t('settings.permissions.always.destructiveTeach')}>
          <span className="prov-state">{t('settings.permissions.always.everyMode')}</span>
        </SettingRow>
      </SetGroup>

      <CascadeNote>
        {richT(t, 'settings.permissions.note', {
          perProject: <b>{t('settings.permissions.perProject')}</b>
        })}
        {codex && <> {t('settings.permissions.codexNote')}</>}
      </CascadeNote>
    </>
  )
}
