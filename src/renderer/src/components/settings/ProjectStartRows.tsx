// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ExternalEngine, ModelId, OptionPatch, Project, SupportedModel, ThinkingMode } from '@shared/protocol'
import { AUTO_COMPACT_DEFAULT_AT, ENGINE_COMPACT_DEFAULT } from '@shared/protocol'
import { engineTier } from '@shared/options'
import { ENGINES, ENGINE_NAME, capsOf } from '@shared/engines'
import { getT, useT } from '../../i18n'
import { useStore } from '../../store'
import { trace } from '../lib/trace'
import { listedModel, modelName } from '../lib/model-label'
import { appTier, engineModels } from '../composer/engine-models'
import { EFFORT_OPTIONS, effortLabel } from './options'
import { CEILING_STOPS, fmtCeiling } from './ceiling'
import { withCurrent } from './engine-controls'
import { CascadeSelect, ResetLink, SettingRow } from './controls'
import { Segmented } from '../controls'
import { useStyleOptions } from './OutputStyleRow'
import { compactTeach, stopOptions, thresholdLabel } from './EngineCompactRow'
import { opt } from '../../i18n/lazy'

const log = trace('settings')

type Option = { value: string; label: string }

const DW_OPTIONS: { value: 'on' | 'off' | null; label: string }[] = [
  opt(null, 'settings.start.dwDefault'),
  opt('on', 'settings.on'),
  opt('off', 'settings.off')
]

const engineModelName = (engine: ExternalEngine, v: ModelId, models: SupportedModel[]): string =>
  v === ENGINES[engine].defaultModel && listedModel(v, models) === v ? getT()('settings.default') : modelName(v, models)

const onOff = (on: boolean): string => getT()(on ? 'settings.on' : 'settings.off')

function useProjectWrite(project: Project): (key: keyof OptionPatch, patch: OptionPatch) => void {
  const setProjectSetting = useStore((s) => s.setProjectSetting)
  return (key, patch) => {
    log('write', { scope: 'project', key, value: patch[key] })
    setProjectSetting(project.id, patch)
  }
}

export function TriSeg({
  ariaLabel,
  value,
  inheritLabel,
  onChange
}: {
  ariaLabel: string
  value: boolean | undefined
  inheritLabel: string
  onChange: (v: boolean | null) => void
}) {
  const cur = value === undefined ? 'inherit' : value ? 'on' : 'off'
  const t = useT()
  return (
    <Segmented
      ariaLabel={ariaLabel}
      options={[
        { value: 'on', label: t('settings.on') },
        { value: 'off', label: t('settings.off') },
        { value: 'inherit', label: inheritLabel }
      ]}
      value={cur}
      onChange={(v) => onChange(v === 'inherit' ? null : v === 'on')}
    />
  )
}

function OverrideRow({
  label,
  ariaLabel,
  teach,
  value,
  inherit,
  options,
  onChange
}: {
  label: string
  ariaLabel: string
  teach: string
  value: string
  inherit: string
  options: Option[]
  onChange: (v: string | null) => void
}) {
  const over = value !== ''
  const t = useT()
  const inheritLabel = t('settings.inheritApp', { value: inherit })
  return (
    <SettingRow label={label} teach={teach} over={over} ctlClass={over ? 'overridden' : undefined}>
      <CascadeSelect
        ariaLabel={ariaLabel}
        value={value}
        inheritLabel={inheritLabel}
        options={options}
        onChange={(v) => onChange(v || null)}
      />
      {over && <ResetLink label={t('settings.resetInheritApp', { value: inherit })} onClick={() => onChange(null)} />}
    </SettingRow>
  )
}

export function ClaudeStartRows({ project }: { project: Project }) {
  const supportedModels = useStore((s) => s.supportedModels)
  const appModel = useStore((s) => appTier(s, 'claude').model)
  const appThinking = useStore((s) => s.thinking)
  const appCeiling = useStore((s) => s.autoCompactCeiling)
  const appIdle = useStore((s) => s.autoCompactIdle)
  const appStyle = useStore((s) => s.outputStyle)
  const styles = useStyleOptions()
  const setDynamicWorkflows = useStore((s) => s.setDynamicWorkflows)
  const write = useProjectWrite(project)
  const o = project.settings
  const own = engineTier('claude', o)
  const dw = project.dynamicWorkflows ?? null
  const t = useT()

  return (
    <>
      <OverrideRow
        label={t('settings.start.model')}
        ariaLabel={t('settings.start.model')}
        teach={t('settings.start.modelTeach', { engine: 'Claude' })}
        value={own.model ? listedModel(own.model, supportedModels) : ''}
        inherit={modelName(appModel, supportedModels)}
        options={engineModels(supportedModels, 'claude').map((m) => ({ value: m.value, label: m.displayName }))}
        onChange={(v) => write('model', { model: v as ModelId | null })}
      />
      <OverrideRow
        label={t('settings.start.effort')}
        ariaLabel={t('settings.start.effort')}
        teach={t('settings.start.effortTeach')}
        value={o?.thinking ?? ''}
        inherit={effortLabel(appThinking)}
        options={EFFORT_OPTIONS}
        onChange={(v) => write('thinking', { thinking: v as ThinkingMode | null })}
      />
      <OverrideRow
        label={t('settings.outputStyle.label')}
        ariaLabel={t('settings.outputStyle.label')}
        teach={t('settings.start.styleTeach')}
        value={o?.outputStyle ?? ''}
        inherit={appStyle || t('settings.default')}
        options={withCurrent(styles, o?.outputStyle, o?.outputStyle)}
        onChange={(v) => write('outputStyle', { outputStyle: v })}
      />
      <OverrideRow
        label={t('settings.compact.label')}
        ariaLabel={t('settings.compact.label')}
        teach={t('settings.start.compactTeach')}
        value={o?.autoCompactCeiling ? String(o.autoCompactCeiling) : ''}
        inherit={fmtCeiling(appCeiling || AUTO_COMPACT_DEFAULT_AT)}
        options={CEILING_STOPS.map((n) => ({ value: String(n), label: fmtCeiling(n) }))}
        onChange={(v) => write('autoCompactCeiling', { autoCompactCeiling: v ? Number(v) : null })}
      />
      <SettingRow
        label={t('settings.start.idle')}
        teach={t('settings.start.idleTeach')}
        over={o?.autoCompactIdle != null}
      >
        <TriSeg
          ariaLabel={t('settings.start.idle')}
          value={o?.autoCompactIdle ?? undefined}
          inheritLabel={t('settings.inheritApp', { value: onOff(appIdle) })}
          onChange={(v) => write('autoCompactIdle', { autoCompactIdle: v })}
        />
      </SettingRow>
      <SettingRow
        label={t('settings.start.dw')}
        teach={t('settings.start.dwTeach')}
        consq={t('settings.start.dwConsq')}
      >
        <Segmented
          ariaLabel={t('settings.start.dw')}
          options={DW_OPTIONS}
          value={dw}
          onChange={(v) => {
            log('write', { scope: 'project', key: 'dynamicWorkflows', value: v })
            setDynamicWorkflows(project.id, v)
          }}
        />
      </SettingRow>
    </>
  )
}

export function EngineStartRows({ project, engine }: { project: Project; engine: ExternalEngine }) {
  const supportedModels = useStore((s) => s.supportedModels)
  const appModel = useStore((s) => appTier(s, engine).model)
  const appThinking = useStore((s) => appTier(s, engine).thinking)
  const keys = ENGINES[engine].settingsKeys!
  const appCompact = useStore((s) => s[keys.compact])
  const write = useProjectWrite(project)
  const ownCompact = project.settings?.[keys.compact]
  const name = ENGINE_NAME[engine]
  const own = project.settings?.[keys.model]
  const value = own ? listedModel(own, supportedModels) : ''
  const models = engineModels(supportedModels, engine).map((m) => ({ value: m.value, label: m.displayName }))
  const efforts = EFFORT_OPTIONS.filter((o) => capsOf(engine).efforts.includes(o.value))
  const t = useT()

  return (
    <>
      <OverrideRow
        label={t('settings.start.model')}
        ariaLabel={t('settings.start.engineModel', { engine: name })}
        teach={t('settings.start.modelTeach', { engine: name })}
        value={value}
        inherit={engineModelName(engine, appModel, supportedModels)}
        options={withCurrent(models, value)}
        onChange={(v) => write(keys.model, { [keys.model]: v as ModelId | null })}
      />
      {efforts.length > 0 && (
        <OverrideRow
          label={t('settings.start.effort')}
          ariaLabel={t('settings.start.engineEffort', { engine: name })}
          teach={t('settings.start.engineEffortTeach', { engine: name })}
          value={project.settings?.[keys.thinking] ?? ''}
          inherit={effortLabel(appThinking)}
          options={efforts}
          onChange={(v) => write(keys.thinking, { [keys.thinking]: v as ThinkingMode | null })}
        />
      )}
      <OverrideRow
        label={t('settings.compact.label')}
        ariaLabel={t('settings.compact.aria', { engine: name })}
        teach={compactTeach(engine)}
        value={ownCompact === undefined ? '' : String(ownCompact)}
        inherit={thresholdLabel(engine, appCompact || ENGINE_COMPACT_DEFAULT[engine])}
        options={[...stopOptions(engine), { value: '0', label: thresholdLabel(engine, 0) }]}
        onChange={(v) => write(keys.compact, { [keys.compact]: v === null ? null : Number(v) })}
      />
    </>
  )
}
