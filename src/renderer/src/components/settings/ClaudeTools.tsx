// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { ModelId, Project } from '@shared/protocol'
import { useT, type T } from '../../i18n'
import { useStore } from '../../store'
import { trace } from '../lib/trace'
import { SettingRow } from './controls'
import { Button, Select, Switch } from '../controls'
import { PluginsRow } from './PluginsRow'
import { Facts } from '../lib/FactDot'

const api = window.api
const log = trace('settings')

function ConnectorsSwitch() {
  const t = useT()
  const [on, setOn] = useState(true)
  useEffect(() => {
    api.getSettings().then((s) => setOn(s.claudeAiConnectors !== false))
  }, [])
  const change = (next: boolean): void => {
    log('write', { scope: 'app', key: 'claudeAiConnectors', value: next })
    setOn(next)
    void api.saveSettings({ claudeAiConnectors: next })
  }
  return (
    <SettingRow label={t('settings.claude.connectors.label')} teach={t('settings.claude.connectors.teach')}>
      <Switch ariaLabel={t('settings.claude.connectors.label')} on={on} onChange={change} />
    </SettingRow>
  )
}

const serversLine = (t: T, list: string[] | null): string => (list ? list.join(' · ') || t('settings.controls.empty') : '')

function McpServersRow({ project }: { project?: Project | undefined }) {
  const openMcp = useStore((s) => s.openMcp)
  const t = useT()
  const [names, setNames] = useState<{ projectId: string; list: string[] } | null>(null)
  const projectId = project?.id
  useEffect(() => {
    if (!projectId) return
    let stale = false
    api.listMcpServerConfigs(projectId).then((all) => {
      if (!stale) setNames({ projectId, list: all.filter((s) => s.scope === 'user').map((s) => s.name) })
    })
    return () => {
      stale = true
    }
  }, [projectId])
  const list = names && names.projectId === projectId ? names.list : null
  return (
    <div className="set-row cfg-row">
      <div className="info">
        <span className="lbl-row">
          <b>{t('settings.plugins.detail.mcpServers')}</b>
        </span>
        <span>{project ? <Facts text={serversLine(t, list)} /> : '—'}</span>
      </div>
      <div className="ctl">
        <Button small onClick={() => openMcp()}>
          {t('settings.openOut')}
        </Button>
      </div>
    </div>
  )
}

function HelperModelRow() {
  const helperModel = useStore((s) => s.helperModel)
  const setHelperModel = useStore((s) => s.setHelperModel)
  const supportedModels = useStore((s) => s.supportedModels)
  const t = useT()
  return (
    <SettingRow label={t('settings.claude.helper.label')} teach={t('settings.claude.helper.teach')}>
      <Select
        className="cascade-pick"
        value={helperModel}
        ariaLabel={t('settings.claude.helper.label')}
        options={supportedModels
          .filter((m) => !m.value.includes(':')).map((m) => ({ value: m.value, label: m.displayName }))}
        onChange={(v) => {
          log('write', { scope: 'app', key: 'helperModel', value: v })
          setHelperModel(v as ModelId)
        }}
      />
    </SettingRow>
  )
}

export function ClaudeTools({ project }: { project?: Project | undefined }) {
  return (
    <>
      <ConnectorsSwitch />
      <McpServersRow project={project} />
      <PluginsRow engine="claude" projectId={project?.id} active />
      <HelperModelRow />
    </>
  )
}
