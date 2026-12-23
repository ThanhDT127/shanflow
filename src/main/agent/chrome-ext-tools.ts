// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createSdkMcpServer, type HookCallbackMatcher, type McpSdkServerConfigWithInstance } from '@anthropic-ai/claude-agent-sdk'
import type { AppToolServer } from '../ports/app-tool-host'
import { CHROME_EXT_SERVER } from '../app-mcp-names'
import { CHROME_CHILD_REFUSAL } from '../browser/chrome/errors'
import { sdkTools } from './app-tool-sdk'

export const CHROME_EXT_TOOL_RULE = `mcp__${CHROME_EXT_SERVER}__*`

const TOOL_PREFIX = `mcp__${CHROME_EXT_SERVER}__`

export const CHROME_EXT_SUBAGENT_GUARD: HookCallbackMatcher = {
  matcher: `${TOOL_PREFIX}.*`,
  hooks: [
    async (input) =>
      input.hook_event_name === 'PreToolUse' && input.agent_id && input.tool_name.startsWith(TOOL_PREFIX)
        ? { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: CHROME_CHILD_REFUSAL } }
        : { continue: true }
  ]
}

const TOOL_TIMEOUT_MS = 86_400_000

export function createChromeExtServer(
  appTools: readonly AppToolServer[],
  sessionId: string
): McpSdkServerConfigWithInstance | undefined {
  const chrome = appTools.find((server) => server.name === CHROME_EXT_SERVER)
  return (
    chrome &&
    createSdkMcpServer({
      name: CHROME_EXT_SERVER,
      version: '1.0.0',
      timeout: TOOL_TIMEOUT_MS,
      tools: sdkTools(chrome, sessionId)
    })
  )
}
