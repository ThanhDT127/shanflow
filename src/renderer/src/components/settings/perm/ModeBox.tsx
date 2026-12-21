// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PermissionMode, Project } from '@shared/protocol'
import { useT } from '../../../i18n'
import { useStore } from '../../../store'
import { trace } from '../../lib/trace'
import { Segmented } from '../../controls'
import { CascadeSelect } from '../controls'
import { ComputerUseRow } from '../ComputerUseRow'
import { CheckInRow } from '../CheckInRow'
import { MODE_SEG, MODE_TIP, PermBox, PermRow, modeShort } from './PermParts'

const log = trace('settings')

export function AppModeBox() {
  const mode = useStore((s) => s.permissionMode)
  const setMode = useStore((s) => s.setPermissionMode)
  const t = useT()
  const options = MODE_SEG.map((o) => ({ value: o.value, label: o.label, tip: t(MODE_TIP[o.value]) }))
  return (
    <PermBox>
      <PermRow title={t('settings.perm.mode.app')} sub={t('settings.forNewSessions')} col>
        <Segmented
          className="prm-modes"
          ariaLabel={t('settings.perm.mode.app')}
          options={options}
          value={mode}
          onChange={(v) => {
            log('write', { scope: 'app', key: 'permissionMode', value: v })
            setMode(v)
          }}
        />
        {mode === 'bypass' && <span className="prm-warn">{t('settings.perm.bypassWarn')}</span>}
      </PermRow>
      <ComputerUseRow />
      <CheckInRow />
    </PermBox>
  )
}

export function ProjectModeBox({ project }: { project: Project }) {
  const appMode = useStore((s) => s.permissionMode)
  const setProjectSetting = useStore((s) => s.setProjectSetting)
  const override = project.settings?.permissionMode
  const mode = override ?? appMode
  const t = useT()
  return (
    <PermBox>
      <PermRow
        title={t('settings.perm.mode.project')}
        sub={t(mode === 'bypass' ? 'settings.perm.bypassWarn' : 'settings.forNewSessions')}
        warn={mode === 'bypass'}
        dot={!!override}
      >
        <CascadeSelect
          ariaLabel={t('settings.perm.mode.project')}
          value={override ?? ''}
          inheritLabel={t('settings.inheritApp', { value: modeShort(appMode) })}
          options={MODE_SEG}
          onChange={(v) => {
            log('write', { scope: 'project', key: 'permissionMode', value: v || null })
            setProjectSetting(project.id, { permissionMode: v ? (v as PermissionMode) : null })
          }}
        />
      </PermRow>
    </PermBox>
  )
}
