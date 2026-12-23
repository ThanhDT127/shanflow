// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { HistoryItem } from '@shared/protocol'
import { startedAgent, type AgySubAgents } from '../local/sub-agents'
import { itemIdsOf, type LedgerEntry } from '../item-ids'
import { historyFromSteps } from '../replay'
import type { AcpPayload, AcpStep } from './acp-step'
import { importedEntries } from './agy-imports'
import { resultText } from './tool-map'

export const AGY_SUB_AGENT_TOOL = 'invoke_subagent'

const inputOf = (acp: AcpPayload, key: string): string => {
  const v = (acp.rawInput as Record<string, unknown> | null | undefined)?.[key]
  return typeof v === 'string' ? v : ''
}

export const subAgentRole = (acp: AcpPayload): string => inputOf(acp, 'Role') || inputOf(acp, 'TypeName') || 'Sub-agent'
export const subAgentPrompt = (acp: AcpPayload): string => inputOf(acp, 'Prompt')

export function subAgentItems(steps: readonly AcpStep[], cwd: string, running: boolean): HistoryItem[] {
  const shown = running && steps.at(-1)?.type === 'TEXT_RESPONSE' ? steps.slice(0, -1) : steps
  return historyFromSteps(shown, { cwd, entries: importedEntries(shown), records: [], ...(running ? { running: true as const } : {}) })
}

export interface SubAgentRunsOf {
  steps: readonly AcpStep[]
  entries: readonly LedgerEntry[]
  parentAgyId: string | undefined
  cwd: string
  running: boolean
}

export function subAgentRuns(agents: AgySubAgents, c: SubAgentRunsOf): Record<string, HistoryItem[]> {
  const ids = itemIdsOf(c.steps, c.entries)
  const runs: Record<string, HistoryItem[]> = {}
  for (const { id, acp } of c.steps) {
    if (acp?.name !== AGY_SUB_AGENT_TOOL) continue
    const agentId = startedAgent(resultText(acp)) ?? startedAgent((c.parentAgyId && agents.answerTo(c.parentAgyId, acp.toolCallId)) || '')
    const steps = agentId && agents.steps(agentId)
    if (!agentId || !steps) continue
    const items = subAgentItems(steps, c.cwd, c.running && agents.running(agentId))
    const prompt = subAgentPrompt(acp)
    runs[ids.get(id) ?? id] = prompt && !items.some((i) => i.kind === 'user') ? [{ kind: 'user', id: `${agentId}:prompt`, text: prompt }, ...items] : items
    agents.forget(agentId)
  }
  return runs
}
