// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ActionCard, ActionStatus, SentMark } from '@shared/protocol'
import {
  CROSS_AGENT_TOOL,
  DELETE_SCHEDULE_TOOL,
  LIST_SCHEDULES_TOOL,
  READ_REPLY_TOOL,
  STOP_SESSION_TOOL,
  REPORT_CODE_REVIEW_TOOL,
  SAVE_SCHEDULE_TOOL,
  START_SESSION_TOOL,
  START_WORKFLOW_TOOL,
  WRAP_UP_TOOL,
  isCodeReview,
  isSessionSend,
  isWrapUp,
  toolSeat
} from '@shared/tool-kind'
import { BOARD_SERVER, BROWSER_SERVER, CHROME_EXT_SERVER, CODEX_BUS_SERVER, COMPUTER_SERVER, OWN_BUS_SERVER, TERMINAL_SERVER } from './app-mcp-names'
import { sentMark } from './message-card'
import { cardDetail, classify, label, resultLabel, summarize, taskCardFields } from './tool-format'

export interface AppMcpCall {
  id: string
  server: string
  tool: string
  args: Record<string, unknown>
  status: 'running' | 'completed' | 'failed'
}

export interface AppMcpCompletion {
  actionId: string
  status: ActionStatus
  output: string
  resultLabel?: string | undefined
  sent?: SentMark | undefined
}

const BUS_SERVERS: ReadonlySet<string> = new Set([CODEX_BUS_SERVER, OWN_BUS_SERVER])
const BROWSER_SERVERS: ReadonlySet<string> = new Set([BROWSER_SERVER])

export const isBusSend = (call: Pick<AppMcpCall, 'server' | 'tool'>): boolean => BUS_SERVERS.has(call.server) && isSessionSend(call.tool)

const CLAUDE_NAMES: ReadonlyMap<string, string> = new Map([
  ['start_session', START_SESSION_TOOL],
  ['list_schedules', LIST_SCHEDULES_TOOL],
  ['save_schedule', SAVE_SCHEDULE_TOOL],
  ['delete_schedule', DELETE_SCHEDULE_TOOL],
  ['wrap_up', WRAP_UP_TOOL],
  ['read_session_reply', READ_REPLY_TOOL],
  ['stop_session', STOP_SESSION_TOOL],
  ['report_code_review', REPORT_CODE_REVIEW_TOOL],
  ['run_cross_engine_agent', CROSS_AGENT_TOOL],
  ['start_workflow', START_WORKFLOW_TOOL]
])

export const appToolName = (call: Pick<AppMcpCall, 'server' | 'tool'>): string =>
  (BUS_SERVERS.has(call.server) && CLAUDE_NAMES.get(call.tool)) || call.tool

export function busCard({ id, tool, args }: AppMcpCall): ActionCard {
  return { id, kind: 'message', name: label(tool), tool, subtitle: summarize(tool, args), ...cardDetail(tool, args), destructive: false, status: 'running' }
}

const BUS_TASKS: ReadonlySet<string> = new Set([CROSS_AGENT_TOOL, START_WORKFLOW_TOOL])

export const isBusTask = (call: Pick<AppMcpCall, 'server' | 'tool'>): boolean => BUS_TASKS.has(appToolName(call))

export function busTaskCard(call: AppMcpCall): ActionCard {
  const tool = appToolName(call)
  return { id: call.id, kind: 'task', name: label(tool), tool, subtitle: summarize(tool, call.args), destructive: false, status: 'running', ...taskCardFields('task', call.args) }
}

export const isBusWrapUp = (call: Pick<AppMcpCall, 'server' | 'tool'>): boolean => isWrapUp(appToolName(call))

export const isBusCodeReview = (call: Pick<AppMcpCall, 'server' | 'tool'>): boolean => isCodeReview(appToolName(call))

export const wrapUpCard = (call: AppMcpCall): ActionCard => formCard(call, WRAP_UP_TOOL)

export const codeReviewCard = (call: AppMcpCall): ActionCard => formCard(call, REPORT_CODE_REVIEW_TOOL)

function formCard({ id, args }: AppMcpCall, tool: string): ActionCard {
  const card = { id, kind: 'other' as const, name: label(tool), tool, subtitle: '' }
  return { ...card, ...cardDetail(tool, args), destructive: false, status: 'running' }
}

export function busCompletion(call: AppMcpCall, text: string): AppMcpCompletion {
  const body = call.args.message
  const base = { actionId: call.id, output: typeof body === 'string' ? body : '' }
  if (call.status === 'running') return { ...base, status: 'running' }
  if (call.status !== 'completed') return { ...base, status: 'error', resultLabel: 'not sent' }
  const outcome = resultLabel('message', text)
  return { ...base, status: 'done', resultLabel: outcome, ...(outcome === 'not sent' ? {} : { sent: sentMark(text) }) }
}

export const isBrowserCall = (call: Pick<AppMcpCall, 'server'>): boolean => BROWSER_SERVERS.has(call.server)

export const isTerminalCall = (call: Pick<AppMcpCall, 'server'>): boolean => call.server === TERMINAL_SERVER

export const browserCard = (call: AppMcpCall): ActionCard => claudeNamedCard(call, BROWSER_SERVER)

export const terminalCard = (call: AppMcpCall): ActionCard => claudeNamedCard(call, TERMINAL_SERVER)

export const isComputerCall = (call: Pick<AppMcpCall, 'server'>): boolean => call.server === COMPUTER_SERVER

export const computerCard = (call: AppMcpCall): ActionCard => claudeNamedCard(call, COMPUTER_SERVER)

export const isChromeExtCall = (call: Pick<AppMcpCall, 'server'>): boolean => call.server === CHROME_EXT_SERVER

export const chromeExtCard = (call: AppMcpCall): ActionCard => claudeNamedCard(call, CHROME_EXT_SERVER)

export const isBoardCall = (call: Pick<AppMcpCall, 'server'>): boolean => call.server === BOARD_SERVER

export const boardCard = (call: AppMcpCall): ActionCard => claudeNamedCard(call, BOARD_SERVER)

function claudeNamedCard({ id, tool: name, args }: AppMcpCall, server: string): ActionCard {
  const tool = `mcp__${server}__${name}`
  return { id, kind: classify(tool), name: label(tool), tool, ...toolSeat(tool), subtitle: summarize(tool, args), ...cardDetail(tool, args), destructive: false, status: 'running' }
}
