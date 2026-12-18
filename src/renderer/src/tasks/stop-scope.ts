// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { capsOf, sessionEngine } from '@shared/engines'
import type { EngineCapabilities } from '@shared/protocol'
import type { SessionTask, State } from '../store/types'
import { isTaskLive } from './task-status'

type StopEnds = Exclude<EngineCapabilities['stopEnds'], false>

export const isLiveBackgroundCommand = (task: SessionTask): boolean => task.taskType === 'local_bash' && isTaskLive(task)

const isLiveBackgroundAgent = (task: SessionTask): boolean =>
  !task.appRun && (task.taskType === 'local_workflow' || (task.taskType === 'local_agent' && !!task.isBackgrounded)) && isTaskLive(task)

const ENDED: Record<StopEnds, (task: SessionTask) => boolean> = {
  commands: isLiveBackgroundCommand,
  agents: isLiveBackgroundAgent
}

export function stopEndsBackground(s: Pick<State, 'sessions' | 'tasks'>, sessionId: string): StopEnds | undefined {
  const session = s.sessions.find((x) => x.id === sessionId)
  const ends = session && capsOf(sessionEngine(session)).stopEnds
  if (!ends) return undefined
  return Object.values(s.tasks[sessionId] ?? {}).some(ENDED[ends]) ? ends : undefined
}
