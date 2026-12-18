// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { capsOf, sessionEngine } from '@shared/engines'
import type { SessionTask, State } from '../store/types'
import { isTaskLive } from './task-status'

export const isLiveBackgroundCommand = (task: SessionTask): boolean => task.taskType === 'local_bash' && isTaskLive(task)

export function stopEndsBackgroundCommands(s: Pick<State, 'sessions' | 'tasks'>, sessionId: string): boolean {
  const session = s.sessions.find((x) => x.id === sessionId)
  if (!session || capsOf(sessionEngine(session)).stopKeepsBackground) return false
  return Object.values(s.tasks[sessionId] ?? {}).some(isLiveBackgroundCommand)
}
