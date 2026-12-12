// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEngine, ScheduleView } from '@shared/protocol'
import { useStore } from '../../store'
import type { RunFix } from './run-outcome'
import type { MessageKey } from '@shared/i18n'
import { useT } from '../../i18n'
import { useScheduleActions } from './schedule-actions'

const LABEL: Record<RunFix, MessageKey> = { 'sign-in': 'schedules.fix.signIn', 'choose-model': 'schedules.fix.chooseModel' }

function signedOut(view: ScheduleView): AgentEngine {
  const why = view.held?.kind === 'signed-out' ? view.held : view.runs.find((r) => r.why?.kind === 'signed-out')?.why
  return why?.kind === 'signed-out' ? why.engine : (view.engine ?? 'claude')
}

export function FixLink({ fix, view }: { fix: RunFix; view: ScheduleView }) {
  const t = useT()
  const openSettings = useStore((s) => s.openSettings)
  const act = useScheduleActions()
  return (
    <button
      type="button"
      className="fix"
      onClick={(e) => {
        e.stopPropagation()
        if (fix === 'sign-in') openSettings(signedOut(view))
        else act.edit(view)
      }}
    >
      {t(LABEL[fix])}
    </button>
  )
}
