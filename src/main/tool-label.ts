// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { CROSS_AGENT_TOOL, READ_REPLY_TOOL, REPORT_CODE_REVIEW_TOOL, START_WORKFLOW_TOOL, STOP_SESSION_TOOL, WRAP_UP_TOOL } from '@shared/tool-kind'
import { isBrowserTool, isChromeExtTool, isChromeTool } from './browser/tool-rows'
import { isTerminalTool } from './terminal/tool-rows'
import { computerLabel } from './computer/tool-rows'
import { boardLabel } from './session/board/board-tool-rows'

const CHECK_MERMAID = 'mcp__diagram__check_mermaid'

const LABEL_BY_TOOL: Record<string, string> = {
  Grep: 'Search',
  Glob: 'Search',
  WebFetch: 'Web',
  WebSearch: 'Web',
  PushNotification: 'Web',
  RemoteTrigger: 'Web',
  DesignSync: 'Web',
  MultiEdit: 'Edit',
  NotebookEdit: 'Edit',
  BashOutput: 'Bash',
  TaskOutput: 'Bash',
  SendMessage: 'Message',
  TaskStop: 'Stop task',
  KillBash: 'Stop task',
  KillShell: 'Stop task',
  RefreshMcpTools: 'MCP refresh',
  ListMcpResourcesTool: 'MCP resource',
  ReadMcpResourceTool: 'MCP resource',
  ReadMcpResourceDirTool: 'MCP resource',
  ToolSearch: 'Tool search',
  [CHECK_MERMAID]: 'Diagram check',
  REPL: 'Analysis',
  CronList: 'Cron',
  CronCreate: 'Cron',
  CronDelete: 'Cron',
  ScheduleWakeup: 'Schedule',
  ReportFindings: 'Findings',
  EnterWorktree: 'Worktree',
  ExitWorktree: 'Worktree',
  AskUserQuestion: 'Question',
  ExitPlanMode: 'Plan',
  EnterPlanMode: 'Plan mode',
  [WRAP_UP_TOOL]: 'Next step',
  [READ_REPLY_TOOL]: 'Session reply',
  [STOP_SESSION_TOOL]: 'Stop session',
  [REPORT_CODE_REVIEW_TOOL]: 'Code review',
  [CROSS_AGENT_TOOL]: 'Agent',
  [START_WORKFLOW_TOOL]: 'Workflow'
}

export function label(toolName: string): string {
  if (toolName.includes('send_message_to_session')) return 'Message'
  if (isBrowserTool(toolName)) return 'Browser'
  if (isChromeExtTool(toolName)) return 'Your browser'
  if (isChromeTool(toolName)) return 'Chrome'
  if (isTerminalTool(toolName)) return 'Terminal'
  return LABEL_BY_TOOL[toolName] ?? computerLabel(toolName) ?? boardLabel(toolName) ?? toolName
}
