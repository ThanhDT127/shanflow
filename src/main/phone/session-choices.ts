// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { capsOf, modelEngine } from '@shared/engines'
import type { Translator } from '@shared/i18n'
import type { AgentEngine, PermissionMode, SessionOptions, SupportedModel } from '@shared/protocol'
import { parseProviderModel } from '@shared/providers'
import { effortLineKey, listedModel, MODE_ORDER, modeLineKey, modelWord, noEffort, rungOnLadder, shownMode } from '@shared/session-words'
import type { ModelChoice, SessionChoices } from './wire'

export const PHONE_MODES: ReadonlySet<PermissionMode> = new Set(['plan', 'default'])

type Current = Pick<SessionOptions, 'model' | 'thinking' | 'permissionMode'>

export function choicesFor(engine: AgentEngine, current: Current, models: SupportedModel[], t: Translator['t']): SessionChoices {
  const provider = parseProviderModel(current.model).provider
  const own = models.filter(
    (m) =>
      modelEngine(m.value) === engine &&
      listedModel(m.value, models) === m.value &&
      (engine !== 'claude' || parseProviderModel(m.value).provider === provider)
  )
  const modes = capsOf(engine).modes
  return {
    model: current.model,
    ...(noEffort(current.model, models) ? {} : { effort: rungOnLadder(current.thinking, engine) }),
    mode: shownMode(engine, current.permissionMode),
    models: own.map(
      (m): ModelChoice => ({
        id: m.value,
        label: modelWord(t, m.value, models),
        ...(m.older ? { older: true } : {}),
        ...(m.supportsEffort ? {} : { noEffort: true })
      })
    ),
    efforts: capsOf(engine).efforts.map((id) => ({ id, label: t(`composer.effort.${id}.label`), line: t(effortLineKey(id, engine)) })),
    modes: MODE_ORDER.filter((m) => modes.includes(m)).map((id) => ({
      id,
      label: t(`composer.mode.${id}.label`),
      line: t(modeLineKey(engine, id)),
      phoneMay: PHONE_MODES.has(id)
    }))
  }
}
