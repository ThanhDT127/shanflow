// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ModelId, SupportedModel } from '@shared/protocol'
import { modelLabelFromRaw } from '@shared/protocol'
import { listedModel, modelWord } from '@shared/session-words'
import { getT } from '../../i18n'

export { listedModel }

export function modelName(v: ModelId, models: SupportedModel[]): string {
  const listed = listedModel(v, models)
  return models.find((m) => m.value === listed)?.displayName ?? modelLabelFromRaw(v)
}

export function modelShortLabel(v: ModelId, models: SupportedModel[]): string {
  return modelWord(getT(), v, models)
}

export function modelFactLabel(v: ModelId, models: SupportedModel[]): string | undefined {
  if (models.some((m) => m.value === v)) return modelShortLabel(v, models)
  const label = modelLabelFromRaw(v)
  return label === v ? undefined : label
}
