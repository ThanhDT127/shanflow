// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ScheduleView, Session } from '@shared/protocol'
import { runRowSessionIds } from '../../store/schedule-selectors'

export function ownSessions(sessions: readonly Session[], schedules: readonly ScheduleView[]): Session[] {
  const { shown, hidden } = runRowSessionIds(schedules, sessions)
  const out = new Set([...hidden, ...shown.values()])
  return sessions.filter((s) => !out.has(s.id))
}
