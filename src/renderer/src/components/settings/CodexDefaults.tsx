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
import { EngineCompactGroup } from './EngineCompactRow'
import { FactDot } from '../lib/FactDot'
import { Select } from '../controls'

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

export function CodexDefaults(_: { project?: Project | undefined; active: boolean }) {
  return (
    <>
      <NewSessionRows />
      <EngineCompactGroup engine="codex" />
      <PrivacyGroup />
    </>
  )
}
