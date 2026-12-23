// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { z } from 'zod'
import { startTitle } from '@shared/nesting'
import type { AppToolDef, AppToolServer, Ports } from '../../ports'
import { MESSAGE_BUS_SERVER } from '../../app-mcp-names'

const STOP_SHAPE = {
  session: z.string().describe("The session's id, as start_session's result or its report gives it")
}

export const STOP_CHILD_TOOLS: readonly AppToolDef[] = [
  {
    name: 'stop_session',
    description:
      "Stop a session you started (a nested session), as the user's Stop button would: its running turn ends and the session stays, so the user can open it and carry on. Use it when that session's work is no longer needed or it's going the wrong way, not while it waits for the user's answer. `session` is the session id from start_session's result or its report.",
    shape: STOP_SHAPE,
    annotations: { title: 'Stop session', openWorldHint: false }
  }
]

export interface StopChildDeps {
  sessions: Pick<Ports['sessionStore'], 'getSession'>
  running: (sessionId: string) => boolean
  stop: (sessionId: string) => Promise<void>
}

async function stopChild(deps: StopChildDeps, origin: string, id: string): Promise<string> {
  const child = deps.sessions.getSession(id.trim())
  if (!child || child.parentId !== origin) return `Error: ${JSON.stringify(id)} isn't a session you started. Use the session id from its start result or report.`
  const title = startTitle(child.title, 0)
  if (!deps.running(child.id)) return `"${title}" isn't running a turn, so there was nothing to stop.`
  await deps.stop(child.id)
  return `Stopped "${title}": its running turn ended, and the session stays.`
}

export function stopChildToolServer(deps: StopChildDeps): AppToolServer {
  const call: AppToolServer['call'] = async (origin, tool, args) => {
    if (tool !== 'stop_session') return `Error: unknown tool "${tool}" on ${MESSAGE_BUS_SERVER}.`
    const a = z.object(STOP_SHAPE).safeParse(args)
    return a.success ? stopChild(deps, origin, a.data.session) : `Error: invalid arguments for ${tool}.`
  }
  return { name: MESSAGE_BUS_SERVER, tools: STOP_CHILD_TOOLS, call }
}
