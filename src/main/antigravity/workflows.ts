// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { TaskEndStatus, WorkflowAgentProgress } from '@shared/protocol'
import { capScript } from '../transcript'
import type { AgyWorkflowAgent } from './local/workflow-agents'

export const AGY_WORKFLOW_TOOL = 'run_workflow'
export const AGY_FINISH_TOOL = 'finish'

export interface AgyWorkflowScript {
  description: string
  phases: string[]
  declared: boolean
  script?: string | undefined
  phaseAt: number[]
  roles: { at: number; match: RegExp }[]
}

const PHASE = /\bphase\(\s*[rRfF]?(['"])((?:\\.|(?!\1).)*)\1/g
const ROLE = /(?:\brole\s*=\s*|['"]role['"]\s*:\s*)[rRfF]?(['"])((?:\\.|(?!\1).)*)\1/g
const SLOT = /\{[^{}]*\}/

const str = (v: unknown): string => (typeof v === 'string' ? v : '')
const unescape = (s: string): string => s.replace(/\\(.)/g, '$1')
const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function roleMatch(literal: string): RegExp {
  return new RegExp(`^${unescape(literal).split(SLOT).map(escapeRe).join('.*')}$`)
}

export function workflowScriptOf(args: Record<string, unknown>): AgyWorkflowScript {
  const description = str(args.Description)
  const text = str(args.Script)
  const phaseHits = [...text.matchAll(PHASE)]
  const phases = phaseHits.map((m) => unescape(m[2] ?? ''))
  const roles = [...text.matchAll(ROLE)].map((m) => ({ at: m.index, match: roleMatch(m[2] ?? '') }))
  return { description, phases, declared: phases.length > 0, ...(text ? { script: capScript(text) } : {}), phaseAt: phaseHits.map((m) => m.index), roles }
}

export function phaseOf(s: AgyWorkflowScript, role: string, previous: number | undefined): number | undefined {
  const first = s.phaseAt[0]
  if (first === undefined) return undefined
  const literal = s.roles.filter((r) => r.at >= first && r.match.test(role)).at(-1)
  if (literal) return s.phaseAt.filter((at) => at < literal.at).length
  return previous ?? 1
}

const CUT_SHORT: Record<TaskEndStatus, WorkflowAgentProgress['state']> = { completed: 'done', failed: 'failed', stopped: 'running' }

function stateOf(a: AgyWorkflowAgent, end: TaskEndStatus | undefined): WorkflowAgentProgress['state'] {
  if (!a.running && !a.killed) return 'done'
  if (end) return CUT_SHORT[end]
  return a.killed ? 'failed' : 'running'
}

export function agentRows(agents: readonly AgyWorkflowAgent[], s: AgyWorkflowScript, end?: TaskEndStatus): WorkflowAgentProgress[] {
  let previous: number | undefined
  return agents.map((a, index) => {
    const label = a.role || a.preview.split('\n', 1)[0]?.trim() || 'Agent'
    const phaseIndex = phaseOf(s, label, previous)
    previous = phaseIndex
    const state = stateOf(a, end)
    return {
      index,
      label,
      ...(phaseIndex !== undefined ? { phaseIndex } : {}),
      phaseTitle: phaseIndex !== undefined ? (s.phases[phaseIndex - 1] ?? '') : '',
      agentId: a.agyId,
      state,
      startedAt: a.createdAt,
      promptPreview: a.preview,
      toolCalls: a.toolCalls,
      ...(state !== 'running' ? { durationMs: Math.max(0, a.modifiedAt - a.createdAt) } : {})
    }
  })
}
