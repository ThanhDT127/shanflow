// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SupportedModel } from '@shared/protocol'

export function withModelLabels(model: SupportedModel): SupportedModel {
  const { description } = model
  const sep = description.indexOf('·')
  const shortLabel = sep < 0 ? '' : description.slice(0, sep).trim().replace(/\s*with 1M context/i, ' 1M')
  return {
    ...model,
    ...(shortLabel ? { shortLabel } : {}),
    ...(/·[^·]*\bthe default\b/i.test(description) ? { isDefault: true } : {}),
    ...(/·\s*Legacy\b/i.test(description) ? { older: true } : {})
  }
}
