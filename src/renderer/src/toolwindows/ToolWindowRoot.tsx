// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { ToolScope, ToolWindowTool } from '@shared/protocol'
import { HouseTooltip } from '../components/lib/overlay/HouseTooltip'
import { startToolPush } from './toolPush'
import { TerminalWindowApp } from './terminal/TerminalWindowApp'
import { BrowserWindowApp } from './browser/BrowserWindowApp'
import { TasksWindowApp } from './tasks/TasksWindowApp'
import { BoardWindowApp } from './board/BoardWindowApp'

export type HostedTool = Extract<ToolWindowTool, 'terminal' | 'browser' | 'tasks' | 'board'>

export const HOSTED_TOOLS: readonly HostedTool[] = ['terminal', 'browser', 'tasks', 'board']

function ToolApp({ tool, scope }: { tool: HostedTool; scope: ToolScope | null }): React.JSX.Element {
  if (tool === 'terminal') return <TerminalWindowApp scope={scope} />
  if (tool === 'browser') return <BrowserWindowApp scope={scope} />
  if (tool === 'board') return <BoardWindowApp scope={scope} />
  return <TasksWindowApp scope={scope} />
}

export function ToolWindowRoot({ tool }: { tool: HostedTool }): React.JSX.Element {
  const [scope, setScope] = useState<ToolScope | null>(null)
  useEffect(() => startToolPush(setScope), [])
  return (
    <>
      <ToolApp tool={tool} scope={scope} />
      <HouseTooltip />
    </>
  )
}
