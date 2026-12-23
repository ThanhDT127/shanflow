// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { EngineScope, OpenTerminalResult } from '@shared/protocol'
import { requireExternalEngine } from '../../ports'
import { terminalHome, type TerminalHome } from '../../terminal/terminal-home'
import type { HandlerContext, HandlersFor } from '../handler-context'

const SCREEN_ROWS = 30

function homeOf(ctx: HandlerContext, scope: EngineScope): TerminalHome | undefined {
  if (typeof scope === 'string') return terminalHome(ctx.sessionStore, scope)
  const project = ctx.projectStore.getProject(scope.projectId)
  return project && { projectId: project.id, cwd: project.path }
}

function openAgyMcpTerminal(ctx: HandlerContext, scope: EngineScope): OpenTerminalResult {
  const engine = requireExternalEngine(ctx, 'antigravity')
  const command = engine.signInCommand?.('mcp')
  if (!command) return { unavailable: true, reason: 'spawn-failed' }
  const home = homeOf(ctx, scope)
  if (!home) return { unavailable: true, reason: 'session-not-found' }
  const terms = ctx.terminalManager
  const res = terms.runListed(home, typeof scope === 'string' ? scope : '', command, 'agy')
  if ('terminalId' in res) {
    const { terminalId } = res
    const shown = (): string | null => terms.entry(home.projectId, terminalId)?.screen.read(SCREEN_ROWS).text ?? null
    engine.driveSignInTerminal?.('mcp', { shown, type: (data) => terms.input({ terminalId, kind: 'data', data }) })
  }
  return res
}

export function agyMcpTerminalHandlers(ctx: HandlerContext): HandlersFor<'openAgyMcpTerminal'> {
  return { openAgyMcpTerminal: async (scope) => openAgyMcpTerminal(ctx, scope) }
}
