// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { capsOf, sessionEngine } from '@shared/engines'
import type { SessionTask, State } from '../store/types'
import { isTaskLive } from './task-status'

export const isLiveBackgroundCommand = (task: SessionTask): boolean => task.taskType === 'local_bash' && isTaskLive(task)

export function stopEndsBackground(s: Pick<State, 'sessions' | 'tasks'>, sessionId: string): 'commands' | number | undefined {
  const session = s.sessions.find((x) => x.id === sessionId)
  const ends = session && capsOf(sessionEngine(session)).stopEnds
  if (!ends) return undefined
  const live = Object.values(s.tasks[sessionId] ?? {}).filter(isLiveBackgroundCommand)
  if (ends === 'commands') return live.length ? ends : undefined
  return live.filter((t) => t.movedBySteer).length || undefined
}
