// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { sessionEngine } from '@shared/engines'
import type { Translator } from '@shared/i18n'
import type { Session, SessionOptions, SupportedModel } from '@shared/protocol'
import { effortWord, modelWord, modeWord, noEffort } from '@shared/session-words'
import type { SessionLabels } from './wire'

export interface LabelDeps {
  optionsOf(session: Session): Pick<SessionOptions, 'model' | 'thinking' | 'permissionMode'>
  models: SupportedModel[]
  t: Translator['t']
}

export function sessionLabels(sessions: Session[], d: LabelDeps): Record<string, SessionLabels> {
  return Object.fromEntries(sessions.map((s) => [s.id, labelsOf(s, d)]))
}

function labelsOf(session: Session, d: LabelDeps): SessionLabels {
  const engine = sessionEngine(session)
  const { model, thinking, permissionMode } = d.optionsOf(session)
  return {
    model: modelWord(d.t, model, d.models),
    ...(noEffort(model, d.models) ? {} : { effort: effortWord(d.t, thinking, engine) }),
    mode: modeWord(d.t, permissionMode, engine)
  }
}
