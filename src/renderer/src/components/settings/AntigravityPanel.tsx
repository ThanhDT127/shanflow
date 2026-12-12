// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect } from 'react'
import type { EngineState, ModelId, ThinkingMode } from '@shared/protocol'
import { AGY_DEFAULT_MODEL, AGY_DEFAULT_THINKING } from '@shared/antigravity'
import { capsOf } from '@shared/engines'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { engineModels } from '../composer/engine-models'
import { listedModel } from '../lib/model-label'
import { trace } from '../lib/trace'
import { useEngineRecheck } from '../newsession/EngineNotice'
import { CascadeNote, SetGroup, SettingRow } from './controls'
import { EFFORT_OPTIONS } from './options'
import { EngineHead } from './EngineStatus'
import { withCurrent } from './engine-controls'
import { AgyCliRow, AgyStatusRow, SignInRow } from './AntigravityRows'
import { EngineCompactGroup } from './EngineCompactRow'
import { Select } from '../controls'

const log = trace('settings')

const STATUS_STATES: ReadonlySet<EngineState> = new Set(['unknown', 'unsupported', 'cant-start', 'missing', 'signed-out'])

const EFFORTS = EFFORT_OPTIONS.filter((o) => capsOf('antigravity').efforts.includes(o.value))

function NewSessionRows() {
  const model = useStore((s) => s.antigravityModel ?? AGY_DEFAULT_MODEL)
  const setModel = useStore((s) => s.setAntigravityModel)
  const thinking = useStore((s) => s.antigravityThinking ?? AGY_DEFAULT_THINKING)
  const setThinking = useStore((s) => s.setAntigravityThinking)
  const supportedModels = useStore((s) => s.supportedModels)
  const models = engineModels(supportedModels, 'antigravity').map((m) => ({ value: m.value, label: m.displayName }))
  const value = listedModel(model, supportedModels)
  const t = useT()
  return (
    <SetGroup label={t('settings.newSessions.group')}>
      <SettingRow label={t('settings.start.model')} teach={t('settings.newSessions.modelTeachOwn', { engine: 'Antigravity', source: 'Gemini' })}>
        <Select
          className="cascade-pick"
          value={value}
          ariaLabel={t('settings.newSessions.engineModelAria', { engine: 'Antigravity' })}
          options={withCurrent(models, value)}
          onChange={(v) => {
            log('write', { scope: 'app', key: 'antigravityModel', value: v })
            setModel(v as ModelId)
          }}
        />
      </SettingRow>
      <SettingRow label={t('settings.start.effort')} teach={t('settings.agy.effortTeach')}>
        <Select
          className="cascade-pick"
          value={thinking}
          ariaLabel={t('settings.newSessions.engineEffortAria', { engine: 'Antigravity' })}
          options={EFFORTS}
          onChange={(v) => {
            log('write', { scope: 'app', key: 'antigravityThinking', value: v })
            setThinking(v as ThinkingMode)
          }}
        />
      </SettingRow>
    </SetGroup>
  )
}

export function AntigravityPanel({ active }: { active: boolean }) {
  const auth = useStore((s) => s.engineAuth.antigravity)
  const loadEngineAuth = useStore((s) => s.loadEngineAuth)
  const t = useT()
  useEffect(() => {
    if (active) void loadEngineAuth(undefined, 'antigravity')
  }, [loadEngineAuth, active])
  useEngineRecheck(false, active)
  if (!auth) return null
  return (
    <>
      <EngineHead engine="antigravity" />
      {STATUS_STATES.has(auth.state) && <AgyStatusRow auth={auth} />}
      <SignInRow auth={auth} />
      <AgyCliRow auth={auth} />
      <NewSessionRows />
      <EngineCompactGroup engine="antigravity" />
      <CascadeNote>{t('settings.agy.notEndorsed')}</CascadeNote>
    </>
  )
}
