// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ModelId, SupportedModel } from '@shared/protocol'
import { modelLabelFromRaw } from '@shared/protocol'
import { ENGINES, modelEngine } from '@shared/engines'
import { getT } from '../../i18n'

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

export function modelName(v: ModelId, models: SupportedModel[]): string {
  const listed = listedModel(v, models)
  return models.find((m) => m.value === listed)?.displayName ?? modelLabelFromRaw(v)
}

export function modelShortLabel(v: ModelId, models: SupportedModel[]): string {
  const listed = listedModel(v, models)
  const m = models.find((mm) => mm.value === listed)
  const engine = ENGINES[modelEngine(v)]
  if (!m) return engine.prefix && engine.defaultModel === v ? getT()('chrome.setting.default') : engine.unlistedLabel(v)
  if (listed === engine.defaultModel) {
    const version = m.shortLabel
    return version && /\d/.test(version) ? getT()('chrome.model.defaultVersion', { version }) : m.displayName
  }
  return m.shortLabel ?? m.displayName
}

export function modelFactLabel(v: ModelId, models: SupportedModel[]): string | undefined {
  if (models.some((m) => m.value === v)) return modelShortLabel(v, models)
  const label = modelLabelFromRaw(v)
  return label === v ? undefined : label
}
