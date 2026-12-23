// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEngine, ExternalEngine, ModelId, OptionPatch, Project, SupportedModel, ThinkingMode } from '@shared/protocol'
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
import { useStyleOptions } from './OutputStyleRow'
import { stopOptions, thresholdLabel } from './EngineCompactRow'
import { PickRow } from './general/PickRow'

const log = trace('settings')

const engineModelName = (engine: ExternalEngine, v: ModelId, models: SupportedModel[]): string =>
  v === ENGINES[engine].defaultModel && listedModel(v, models) === v ? getT()('settings.default') : modelName(v, models)

const onOff = (on: boolean): string => getT()(on ? 'settings.on' : 'settings.off')

const onOffOptions = (): { value: string; label: string }[] => [
  { value: 'on', label: onOff(true) },
  { value: 'off', label: onOff(false) }
]

export function projectSets(project: Project, engine: AgentEngine): boolean {
  const o = project.settings
  const keys = ENGINES[engine].settingsKeys
  const set = (v: unknown): boolean => v !== undefined && v !== null && v !== ''
  if (keys) return [o?.[keys.model], o?.[keys.thinking], o?.[keys.compact]].some(set)
  return [engineTier('claude', o).model, o?.thinking, o?.outputStyle, o?.autoCompactCeiling || undefined, o?.autoCompactIdle, project.dynamicWorkflows].some(set)
}

function useProjectWrite(project: Project): (key: keyof OptionPatch, patch: OptionPatch) => void {
  const setProjectSetting = useStore((s) => s.setProjectSetting)
  return (key, patch) => {
    log('write', { scope: 'project', key, value: patch[key] })
    setProjectSetting(project.id, patch)
  }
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
  const idle = o?.autoCompactIdle
  const t = useT()
  const app = (value: string): string => t('settings.inheritApp', { value })

  return (
    <>
      <PickRow
        label={t('settings.start.model')}
        value={own.model ? listedModel(own.model, supportedModels) : ''}
        defaultLabel={app(modelName(appModel, supportedModels))}
        options={engineModels(supportedModels, 'claude').map((m) => ({ value: m.value, label: m.displayName }))}
        onChange={(v) => write('model', { model: v as ModelId | null })}
      />
      <PickRow
        label={t('settings.start.effort')}
        value={o?.thinking ?? ''}
        defaultLabel={app(effortLabel(appThinking))}
        options={EFFORT_OPTIONS}
        onChange={(v) => write('thinking', { thinking: v as ThinkingMode | null })}
      />
      <PickRow
        label={t('settings.outputStyle.label')}
        value={o?.outputStyle ?? ''}
        defaultLabel={app(appStyle || t('settings.default'))}
        options={withCurrent(styles, o?.outputStyle, o?.outputStyle)}
        onChange={(v) => write('outputStyle', { outputStyle: v })}
      />
      <PickRow
        label={t('settings.pgen.compactAt')}
        line={t('settings.pgen.compactAtLine')}
        value={o?.autoCompactCeiling ? String(o.autoCompactCeiling) : ''}
        defaultLabel={app(fmtCeiling(appCeiling || AUTO_COMPACT_DEFAULT_AT))}
        options={CEILING_STOPS.map((n) => ({ value: String(n), label: fmtCeiling(n) }))}
        onChange={(v) => write('autoCompactCeiling', { autoCompactCeiling: v ? Number(v) : null })}
      />
      <PickRow
        label={t('settings.pgen.idle')}
        line={t('settings.pgen.idleLine')}
        value={idle == null ? '' : idle ? 'on' : 'off'}
        defaultLabel={app(onOff(appIdle))}
        options={onOffOptions()}
        onChange={(v) => write('autoCompactIdle', { autoCompactIdle: v === null ? null : v === 'on' })}
      />
      <PickRow
        label={t('settings.start.dw')}
        line={t('settings.pgen.dwLine')}
        value={project.dynamicWorkflows ?? ''}
        defaultLabel={t('settings.pgen.dwPlan')}
        options={onOffOptions()}
        onChange={(v) => {
          log('write', { scope: 'project', key: 'dynamicWorkflows', value: v })
          setDynamicWorkflows(project.id, v as 'on' | 'off' | null)
        }}
      />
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
  const app = (v: string): string => t('settings.inheritApp', { value: v })

  return (
    <>
      <PickRow
        label={t('settings.start.model')}
        ariaLabel={t('settings.start.engineModel', { engine: name })}
        value={value}
        defaultLabel={app(engineModelName(engine, appModel, supportedModels))}
        options={withCurrent(models, value)}
        onChange={(v) => write(keys.model, { [keys.model]: v as ModelId | null })}
      />
      {efforts.length > 0 && (
        <PickRow
          label={t('settings.start.effort')}
          ariaLabel={t('settings.start.engineEffort', { engine: name })}
          value={project.settings?.[keys.thinking] ?? ''}
          defaultLabel={app(effortLabel(appThinking))}
          options={efforts}
          onChange={(v) => write(keys.thinking, { [keys.thinking]: v as ThinkingMode | null })}
        />
      )}
      <PickRow
        label={t('settings.pgen.compactAt')}
        line={t('settings.pgen.compactAtLine')}
        ariaLabel={t('settings.pgen.engineCompactAt', { engine: name })}
        value={ownCompact == null ? '' : String(ownCompact)}
        defaultLabel={app(thresholdLabel(engine, appCompact || ENGINE_COMPACT_DEFAULT[engine]))}
        options={[...stopOptions(engine), { value: '0', label: thresholdLabel(engine, 0) }]}
        onChange={(v) => write(keys.compact, { [keys.compact]: v === null ? null : Number(v) })}
      />
    </>
  )
}
