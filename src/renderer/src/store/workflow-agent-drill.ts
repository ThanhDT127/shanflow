// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
const PREFIX = 'wf-agent:'

export const workflowAgentDrillId = (index: number): string => `${PREFIX}${index}`

export const WORKFLOW_PLAN_DRILL = 'wf-plan'

export function workflowAgentDrillIndex(id: string | undefined): number | undefined {
  if (!id?.startsWith(PREFIX)) return undefined
  const index = Number(id.slice(PREFIX.length))
  return Number.isInteger(index) ? index : undefined
}

export const isWorkflowPageDrill = (id: string | undefined): boolean =>
  id === WORKFLOW_PLAN_DRILL || workflowAgentDrillIndex(id) !== undefined
