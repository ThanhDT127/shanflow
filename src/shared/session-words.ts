// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { capsOf, ENGINES, modelEngine, planAllowed } from './engines'
import type { MessageKey, Translator } from './i18n'
import type { AgentEngine, ModelId, PermissionMode, SupportedModel, ThinkingMode } from './protocol'

type T = Translator['t']

const LEVEL: Record<ThinkingMode, string> = { low: 'low', medium: 'medium', high: 'high', extra: 'xhigh', max: 'high', ultra: 'xhigh', persistent: 'xhigh' }
const OWN_LEVEL: Partial<Record<AgentEngine, Partial<Record<ThinkingMode, string>>>> = { codex: { ultra: 'ultra', persistent: 'persistent' } }

export const effortLevel = (rung: ThinkingMode, engine: AgentEngine = 'claude'): string => OWN_LEVEL[engine]?.[rung] ?? LEVEL[rung]

export function rungOnLadder(rung: ThinkingMode, engine: AgentEngine): ThinkingMode {
  const ladder = capsOf(engine).efforts
  if (ladder.includes(rung)) return rung
  return ladder.find((r) => effortLevel(r, engine) === LEVEL[rung]) ?? rung
}

export const effortWord = (t: T, rung: ThinkingMode, engine: AgentEngine): string =>
  t(`composer.effort.${rungOnLadder(rung, engine)}.label` as MessageKey)

export const shownMode = (engine: AgentEngine, mode: PermissionMode): PermissionMode =>
  mode === 'plan' && !planAllowed(engine) ? 'default' : mode

export const MODE_ORDER: readonly PermissionMode[] = ['plan', 'default', 'acceptEdits', 'auto', 'bypass']

const CODEX_MODE_LINE: Partial<Record<PermissionMode, MessageKey>> = {
  default: 'composer.mode.default.codexDesc',
  acceptEdits: 'composer.mode.acceptEdits.codexDesc',
  auto: 'composer.mode.auto.codexDesc',
  bypass: 'composer.mode.bypass.codexDesc'
}

export function modeLineKey(engine: AgentEngine, mode: PermissionMode): MessageKey {
  if (engine === 'codex') return CODEX_MODE_LINE[mode] ?? (`composer.mode.${mode}.desc` as MessageKey)
  if (engine === 'antigravity' && mode === 'auto') return 'composer.mode.auto.agyDesc'
  return `composer.mode.${mode}.desc` as MessageKey
}

export const effortLineKey = (rung: ThinkingMode, engine: AgentEngine): MessageKey =>
  engine === 'codex' && rung === 'ultra' ? 'composer.effort.ultra.codexTeach' : (`composer.effort.${rung}.teach` as MessageKey)

export const modeWord = (t: T, mode: PermissionMode, engine: AgentEngine): string =>
  t(`composer.mode.${shownMode(engine, mode)}.short` as MessageKey)

export function listedModel(v: ModelId, models: SupportedModel[]): ModelId {
  const engine = modelEngine(v)
  if (v !== ENGINES[engine].defaultModel) return v
  const entry = models.find((m) => m.value === v)
  const rows = models.filter((m) => m !== entry && modelEngine(m.value) === engine)
  const resolved = entry?.resolvedModel
  const version = entry?.shortLabel
  const target = (resolved && rows.find((m) => m.value === resolved || m.resolvedModel === resolved)) ||
    rows.find((m) => m.isDefault) ||
    (version && /\d/.test(version) && rows.find((m) => m.shortLabel === version))
  return target ? target.value : v
}

export function modelWord(t: T, v: ModelId, models: SupportedModel[]): string {
  const listed = listedModel(v, models)
  const m = models.find((mm) => mm.value === listed)
  const engine = ENGINES[modelEngine(v)]
  if (!m) return engine.prefix && engine.defaultModel === v ? t('chrome.setting.default') : engine.unlistedLabel(v)
  if (listed === engine.defaultModel) {
    const version = m.shortLabel
    return version && /\d/.test(version) ? t('chrome.model.defaultVersion', { version }) : m.displayName
  }
  return m.shortLabel ?? m.displayName
}

export function noEffort(v: ModelId, models: SupportedModel[]): boolean {
  const info = models.find((m) => m.value === listedModel(v, models))
  return !!info && !info.supportsEffort
}
