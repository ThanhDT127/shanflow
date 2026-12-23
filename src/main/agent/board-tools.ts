// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createSdkMcpServer, type McpSdkServerConfigWithInstance } from '@anthropic-ai/claude-agent-sdk'
import type { AppToolServer } from '../ports/app-tool-host'
import { BOARD_SERVER } from '../app-mcp-names'
import { sdkTools } from './app-tool-sdk'

export const BOARD_TOOL_RULE = `mcp__${BOARD_SERVER}__*`

export function createBoardServer(appTools: readonly AppToolServer[], sessionId: string): McpSdkServerConfigWithInstance | undefined {
  const board = appTools.find((server) => server.name === BOARD_SERVER)
  return board && createSdkMcpServer({ name: BOARD_SERVER, version: '1.0.0', tools: sdkTools(board, sessionId) })
}
