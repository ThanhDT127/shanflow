// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { StopAsk, StopTasks } from '../../tasks/stop-tasks'

export interface StopAskState {
  ask: StopAsk | undefined
  pending: boolean
  stop: (taskIds: string[], agreedToAll?: boolean) => Promise<void>
  agree: () => Promise<void>
  cancel: () => void
}

export function useStopAsk(onStop: StopTasks): StopAskState {
  const [ask, setAsk] = useState<StopAsk>()
  const [pending, setPending] = useState(false)

  const stop = async (taskIds: string[], agreedToAll = false): Promise<void> => {
    setPending(true)
    const left = await onStop(taskIds)
    if (left && agreedToAll && !left.turn) await onStop(left.taskIds, true)
    else setAsk(left)
    setPending(false)
  }

  const agree = async (): Promise<void> => {
    setAsk(undefined)
    setPending(true)
    await onStop(ask!.taskIds, true)
    setPending(false)
  }

  return { ask, pending, stop, agree, cancel: () => setAsk(undefined) }
}
