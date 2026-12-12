// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, useState } from 'react'
import type { NetworkMode, PermissionMode, PermissionRuleInfo, Project } from '@shared/protocol'
import { isCodexSession } from '@shared/codex'
import { getT, useT } from '../../i18n'
import { useStore } from '../../store'
import {
  NETWORK_OPTIONS,
  NETWORK_TEXT,
  networkInheritLabel,
  networkOf
} from '../composer/network-options'
import { trace } from '../lib/trace'
import { MODE_OPTIONS, modeLabel } from './options'
import { CascadeSelect, ResetLink, SetEmpty, SettingRow, SideLbl } from './controls'
import { SandboxRows } from './SandboxRows'
import { FactDot } from '../lib/FactDot'
import { richT } from '../../i18n/rich'
import { textRecord } from '../../i18n/lazy'

const api = window.api
const log = trace('settings')

const VERDICT: Record<PermissionRuleInfo['decision'], string> = textRecord({ allow: 'common.allow', deny: 'common.deny' })

function NetworkAccessRow({
  value,
  inheritLabel,
  teach,
  onChange
}: {
  value: NetworkMode | undefined
  inheritLabel: string
  teach: string
  onChange: (network: NetworkMode | null) => void
}) {
  const override = value === undefined ? undefined : networkOf(value)
  const t = useT()
  return (
    <SettingRow label={NETWORK_TEXT.settingLabel} teach={teach} over={!!override} ctlClass={override ? 'overridden' : undefined}>
      <CascadeSelect
        ariaLabel={NETWORK_TEXT.settingLabel}
        value={override ?? ''}
        inheritLabel={inheritLabel}
        options={NETWORK_OPTIONS}
        onChange={(v) => onChange(v ? networkOf(v) : null)}
      />
      {override && (
        <ResetLink label={t('settings.resetTo', { label: inheritLabel.replace('Inherit', 'inherit') })} onClick={() => onChange(null)} />
      )}
    </SettingRow>
  )
}

export const fmtSavedAt = (ms?: number): string => (ms ? getT().date(ms, { month: 'short', day: 'numeric' }) : '')

export function ProjectPermissionsPanel({ project }: { project: Project }) {
  const appMode = useStore((s) => s.permissionMode)
  const setProjectSetting = useStore((s) => s.setProjectSetting)
  const hostsCodex = useStore((s) => s.sessions.some((x) => x.projectId === project.id && isCodexSession(x)))
  const [rules, setRules] = useState<PermissionRuleInfo[]>([])
  const shownProject = useRef(project.id)
  const override = project.settings?.permissionMode
  const t = useT()

  useEffect(() => {
    shownProject.current = project.id
    let cancelled = false
    api.listPermissionRules(project.id).then((r) => {
      if (!cancelled) setRules(r)
    })
    return () => {
      cancelled = true
    }
  }, [project.id])

  const remove = (toolName: string): void => {
    log('removePermissionRule', { projectId: project.id, toolName })
    const pid = project.id
    api.removePermissionRule(pid, toolName).then((r) => {
      if (shownProject.current === pid) setRules(r)
    })
  }

  return (
    <>
      <SettingRow
        label={t('settings.permissions.project.label')}
        teach={t('settings.permissions.project.teach')}
        over={!!override}
        ctlClass={override ? 'overridden' : undefined}
      >
        <CascadeSelect
          ariaLabel={t('settings.permissions.project.label')}
          value={override ?? ''}
          inheritLabel={t('settings.inheritApp', { value: modeLabel(appMode) })}
          options={MODE_OPTIONS}
          onChange={(v) => {
            log('write', { scope: 'project', key: 'permissionMode', value: v || null })
            setProjectSetting(project.id, { permissionMode: v ? (v as PermissionMode) : null })
          }}
        />
        {override && (
          <ResetLink
            label={t('settings.resetInheritApp', { value: modeLabel(appMode) })}
            onClick={() => {
              log('write', { scope: 'project', key: 'permissionMode', value: null })
              setProjectSetting(project.id, { permissionMode: null })
            }}
          />
        )}
      </SettingRow>

      {api.platform !== 'win32' && <SandboxRows projectId={project.id} />}

      {hostsCodex && (
        <NetworkAccessRow
          value={project.settings?.network}
          inheritLabel={networkInheritLabel(undefined)}
          teach={NETWORK_TEXT.projectTeach}
          onChange={(network) => {
            log('write', { scope: 'project', key: 'network', value: network })
            setProjectSetting(project.id, { network })
          }}
        />
      )}

      <SideLbl title={t('settings.permissions.rules.teach')}>{t('settings.permissions.rules.label')}</SideLbl>

      {rules.length === 0 && <SetEmpty />}
      {rules.map((r) => (
        <div className="set-row cfg-row" key={`${r.decision}:${r.toolName}`}>
          <div className="info">
            <b>
              <span className={`vd ${r.decision}`}>{VERDICT[r.decision]}</span>
              {r.toolName}
            </b>
            <span>
              {r.savedFrom ? (
                <>
                  {richT(t, 'settings.permissions.rules.savedIn', { session: <i>{r.savedFrom}</i> })}
                  {r.savedAt ? (
                    <>
                      <FactDot />
                      {fmtSavedAt(r.savedAt)}
                    </>
                  ) : null}
                </>
              ) : (
                t('settings.permissions.rules.saved')
              )}
            </span>
          </div>
          <div className="ctl">
            <ResetLink label={t('settings.permissions.rules.remove')} onClick={() => remove(r.toolName)} />
          </div>
        </div>
      ))}
    </>
  )
}
