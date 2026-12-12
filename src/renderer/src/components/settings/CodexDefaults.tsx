// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ModelId, Project, ThinkingMode } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { engineModels } from '../composer/engine-models'
import { CODEX_NOTE, OPENAI_PRIVACY_URL, OPENAI_TERMS_URL } from '../engines/engine-copy'
import { listedModel } from '../lib/model-label'
import { trace } from '../lib/trace'
import { EFFORT_OPTIONS } from './options'
import { SetGroup, SettingRow } from './controls'
import { withCurrent } from './engine-controls'
import { useCodexRoster } from './useCodexRoster'
import { PluginsRow } from './PluginsRow'
import { EngineCompactGroup } from './EngineCompactRow'
import { FactDot, Facts } from '../lib/FactDot'
import { Select } from '../controls'

const api = window.api
const log = trace('settings')



function NewSessionRows() {
  const codexModel = useStore((s) => s.codexModel)
  const setCodexModel = useStore((s) => s.setCodexModel)
  const codexThinking = useStore((s) => s.codexThinking)
  const setCodexThinking = useStore((s) => s.setCodexThinking)
  const supportedModels = useStore((s) => s.supportedModels)
  const models = engineModels(supportedModels, 'codex').map((m) => ({ value: m.value, label: m.displayName }))
  const value = listedModel(codexModel, supportedModels)
  const t = useT()
  return (
    <SetGroup label={t('settings.newSessions.group')}>
      <SettingRow label={t('settings.start.model')} teach={t('settings.newSessions.modelTeachOwn', { engine: 'Codex', source: 'Codex' })}>
        <Select
          className="cascade-pick"
          value={value}
          ariaLabel={t('settings.newSessions.engineModelAria', { engine: 'Codex' })}
          options={withCurrent(models, value)}
          onChange={(v) => {
            log('write', { scope: 'app', key: 'codexModel', value: v })
            setCodexModel(v as ModelId)
          }}
        />
      </SettingRow>
      <SettingRow label={t('settings.start.effort')} teach={t('settings.codex.effortTeach')}>
        <Select
          className="cascade-pick"
          value={codexThinking}
          ariaLabel={t('settings.newSessions.engineEffortAria', { engine: 'Codex' })}
          options={EFFORT_OPTIONS}
          onChange={(v) => {
            log('write', { scope: 'app', key: 'codexThinking', value: v })
            setCodexThinking(v as ThinkingMode)
          }}
        />
      </SettingRow>
    </SetGroup>
  )
}

const rosterLine = (none: string, names: string[] | null): string => (names ? names.join(' · ') || none : '')

function ToolsGroup({ project, active }: { project?: Project | undefined; active: boolean }) {
  const roster = useCodexRoster(project?.id, active)
  const names = roster && roster.filter((s) => s.source !== 'project').map((s) => s.name)
  const t = useT()
  return (
    <SetGroup label={t('settings.tab.tools')}>
      <div className="set-row cfg-row">
        <div className="info">
          <span className="lbl-row">
            <b>{t('settings.plugins.detail.mcpServers')}</b>
          </span>
          <span>
            <Facts text={rosterLine(t('settings.skills.focus.none'), names)} />
          </span>
        </div>
        <div className="ctl">
          <button
            type="button"
            className="reset-link"
            onClick={() => void api.openCodexConfig()}
          >
            ~/.codex/config.toml ↗
          </button>
        </div>
      </div>
      <PluginsRow engine="codex" projectId={project?.id} active={active} />
    </SetGroup>
  )
}

function PrivacyGroup() {
  const t = useT()
  return (
    <SetGroup label={t('settings.tab.privacy')}>
      <SettingRow label={t('settings.codex.privacy.sent')} teach={CODEX_NOTE.privacyTeach} consq={CODEX_NOTE.privacySent}>
        <a className="lnk" href={OPENAI_TERMS_URL} target="_blank" rel="noreferrer">
          {t('settings.codex.privacy.terms')}
        </a>
        <FactDot />
        <a className="lnk" href={OPENAI_PRIVACY_URL} target="_blank" rel="noreferrer">
          {t('settings.codex.privacy.privacy')}
        </a>
      </SettingRow>
    </SetGroup>
  )
}

export function CodexDefaults({ project, active }: { project?: Project | undefined; active: boolean }) {
  return (
    <>
      <NewSessionRows />
      <EngineCompactGroup engine="codex" />
      <ToolsGroup project={project} active={active} />
      <PrivacyGroup />
    </>
  )
}
