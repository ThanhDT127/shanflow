// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { UnstoppedTask } from '@shared/protocol'

export interface StopAsk {
  taskIds: string[]
  commands: number
  turn: boolean
}

export type StopTasks = (taskIds: string[], endAll?: boolean) => Promise<StopAsk | undefined>
export type StopOneTask = (taskId: string, endAll?: boolean) => Promise<UnstoppedTask | undefined>

export const stopTasksWith =
  (stopOne: StopOneTask): StopTasks =>
  async (taskIds, endAll) => {
    if (endAll) {
      for (const id of taskIds) await stopOne(id, true)
      return undefined
    }
    const left = await Promise.all(taskIds.map((id) => stopOne(id)))
    const asks = left.flatMap((l, i) => (l?.why === 'ask' ? [{ ...l, taskId: taskIds[i]! }] : []))
    const [first] = asks
    return first && { taskIds: asks.map((a) => a.taskId), commands: first.commands, turn: first.turn }
  }
