// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { engineModelId, modelEngine } from '@shared/engines'
import { engineDefaults } from '@shared/options'
import { ANTHROPIC_KEY_MISSING_TITLE } from '@shared/sign-in-title'
import { openWriteTree, type WriteTree } from './write-tree'
import { sessionRoot } from '@shared/protocol'
import { FRESH_CHECKOUT } from '../../transcript'
import type { AgentEngine, PermissionMode, ModelId, Session, ThinkingMode } from '@shared/protocol'
import type { CrossAgentSpec, Ports } from '../../ports'

export interface AgentAsk {
  engine: AgentEngine
  prompt: string
  writes?: boolean | undefined
  worktree?: boolean | undefined
  model?: string | undefined
  effort?: ThinkingMode | undefined
}

export const EFFORT_LEVEL: Record<ThinkingMode, string> = { low: 'low', medium: 'medium', high: 'high', extra: 'xhigh', max: 'high', ultra: 'xhigh', persistent: 'xhigh' }

function modelFor(engine: AgentEngine, raw: string | undefined): ModelId | undefined {
  const id = raw?.trim()
  if (!id) return undefined
  const full = engineModelId(engine, id)
  return modelEngine(full) === engine ? full : undefined
}

export async function agentSpec(
  ports: Pick<Ports, 'settings' | 'projectStore' | 'worktreeGit' | 'providers'>,
  session: Session,
  ask: AgentAsk,
  { taskId, signal, mode }: Pick<CrossAgentSpec, 'taskId' | 'signal'> & { mode: PermissionMode }
): Promise<{ spec: CrossAgentSpec; tree?: WriteTree }> {
  const project = ports.projectStore.getProject(session.projectId)?.settings
  const app = ports.settings.getSettings()
  const defaults = engineDefaults(ask.engine, project, app)
  validateAccess(ask, session, mode)
  const model = modelFor(ask.engine, ask.model) ?? defaults.model
  const onKey = ask.engine === 'claude' && !!ports.providers?.hasKey('claude')
  const spawnEnv = onKey ? ports.providers?.helper({ provider: 'claude', model }, model)?.env : undefined
  if (onKey && !spawnEnv) throw new Error(`${ANTHROPIC_KEY_MISSING_TITLE}.`)
  const spec: CrossAgentSpec = {
    parentSessionId: session.id,
    taskId,
    cwd: sessionRoot(session),
    prompt: ask.prompt,
    model,
    effort: ask.effort ?? defaults.thinking,
    signal,
    ...(spawnEnv ? { spawnEnv } : {})
  }
  if (!ask.writes) return { spec }
  const tree = ask.worktree ? await openWriteTree(ports.worktreeGit, spec.cwd, ask.engine) : undefined
  spec.cwd = tree?.cwd ?? spec.cwd
  spec.writes = true
  spec.network = project?.network === 'on'
  spec.bypass = mode === 'bypass'
  spec.gitRoots = (await ports.worktreeGit.agentRepo?.(spec.cwd))?.roots ?? []
  spec.prompt = (tree
    ? `Work in the supplied worktree on ${tree.branch}. ${FRESH_CHECKOUT} Commit your changes there. Report the branch and any uncommitted work.`
    : 'You may edit in this folder. Leave unrelated changes alone. If edits would collide, you may make a git worktree under .claude/worktrees/, commit there and report its path and branch.') + '\n\n' + ask.prompt
  return tree ? { spec, tree } : { spec }
}

export function writerMode(requested: PermissionMode, current: PermissionMode): PermissionMode {
  if (requested === 'plan' || current === 'plan') return 'plan'
  return requested === current ? current : 'default'
}

function validateAccess(ask: AgentAsk, session: Session, mode: PermissionMode): void {
  if (ask.worktree && !ask.writes) throw new Error('A separate worktree needs writes: true.')
  if (ask.writes && session.readOnly) throw new Error('Review sessions are read-only.')
  if (ask.writes && mode === 'plan') throw new Error('Writing agents cannot run in Plan mode.')
}
