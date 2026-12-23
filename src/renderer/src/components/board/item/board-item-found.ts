// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createContext, useContext, useEffect, useState } from 'react'
import type { BoardItem, BoardOutput, BoardOutputFound } from '@shared/protocol'
import { boardItemOutputs } from '@shared/board/board-outputs'
import { trace } from '../../lib/trace'
import { useBoardHost } from '../board-host'

const log = trace('board')

export interface BoardFound extends BoardOutputFound {
  readonly kind: BoardOutput['kind']
}

const BoardFoundContext = createContext<readonly BoardFound[]>([])

export const BoardFoundProvider = BoardFoundContext.Provider

export const useBoardFound = (): readonly BoardFound[] => useContext(BoardFoundContext)

export function useItemFound(item: BoardItem): BoardFound[] {
  const { projectId } = useBoardHost()
  const [answer, setAnswer] = useState<{ asked: string; found: readonly BoardOutputFound[] }>({ asked: '', found: [] })
  const outputs = boardItemOutputs(item)
  const asked = outputs.map((output) => JSON.stringify(output)).join('\n')
  useEffect(() => {
    if (!projectId || !asked) return
    let live = true
    log('item.outputs', { itemNumber: item.number })
    void window.api.boardOutputs(projectId, item.number).then((found) => live && setAnswer({ asked, found }))
    return () => {
      live = false
    }
  }, [projectId, item.number, asked])
  const answered = answer.asked.split('\n')
  return outputs.flatMap((output) => {
    const found = answered.includes(JSON.stringify(output)) && answer.found.find((one) => one.n === output.n)
    return found ? [{ ...found, kind: output.kind }] : []
  })
}
