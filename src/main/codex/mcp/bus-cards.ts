// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ActionCard } from '@shared/protocol'
import * as app from '../../app-mcp-cards'
import { isRecord } from '../approval-facts'
import type { ItemCompletion } from '../cards'
import type { ThreadItem } from '../server/protocol/v2/ThreadItem'

export type McpItem = Extract<ThreadItem, { type: 'mcpToolCall' }>

export const appCall = (item: McpItem): app.AppMcpCall => ({
  id: item.id,
  server: item.server,
  tool: item.tool,
  args: isRecord(item.arguments) ? item.arguments : {},
  status: item.status === 'inProgress' ? 'running' : item.status
})

export const isBusSend = (item: McpItem): boolean => app.isBusSend(item)

export const mcpToolName = (item: McpItem): string => app.appToolName(item)

export const busCard = (item: McpItem): ActionCard => app.busCard(appCall(item))

export function ownCard(item: McpItem): ActionCard | undefined {
  const call = appCall(item)
  if (app.isBusWrapUp(call)) return app.wrapUpCard(call)
  if (app.isBusCodeReview(call)) return app.codeReviewCard(call)
  return app.isBusCrossAgent(call) ? app.crossAgentCard(call) : undefined
}

export const busCompletion = (item: McpItem, text: string): ItemCompletion => app.busCompletion(appCall(item), text)
