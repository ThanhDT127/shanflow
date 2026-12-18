// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ProjectId, SessionStatus } from '@shared/protocol'
import type { State } from '../../store/types'
import { shownStatuses } from '../../store/session-status'

const NEEDS_YOU = new Set<SessionStatus>(['awaiting-permission', 'awaiting-input', 'stopped', 'error'])

type CountInput = Pick<State, 'sessions' | 'statuses'>
type CountState = Pick<State, 'sessions' | 'statuses' | 'presenceLit' | 'runMeta' | 'runPhase'>

let last: { input: CountInput; byProject: Map<ProjectId, number> } | undefined

function countsByProject(s: CountState): Map<ProjectId, number> {
  const input = { sessions: s.sessions, statuses: shownStatuses(s) }
  if (last && last.input.sessions === input.sessions && last.input.statuses === input.statuses) return last.byProject
  const byProject = new Map<ProjectId, number>()
  for (const x of input.sessions) {
    const n = byProject.get(x.projectId) ?? 0
    byProject.set(x.projectId, n + (NEEDS_YOU.has(input.statuses[x.id] ?? x.status) ? 1 : 0))
  }
  last = { input, byProject }
  return byProject
}

export const needsYouCount = (s: CountState, projectId: ProjectId): number => countsByProject(s).get(projectId) ?? 0
