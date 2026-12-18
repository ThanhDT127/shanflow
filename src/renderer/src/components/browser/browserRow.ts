// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { BROWSER_TOOL_PREFIX, CHROME_EXT_TOOL_PREFIX, chromeToolName } from '@shared/tool-kind'

export function isBrowserTool(tool: string | undefined): boolean {
  return !!tool?.startsWith(BROWSER_TOOL_PREFIX)
}

export function isChromeTool(tool: string | undefined): boolean {
  return chromeToolName(tool) !== undefined
}

export function isChromeExtTool(tool: string | undefined): boolean {
  return !!tool?.startsWith(CHROME_EXT_TOOL_PREFIX)
}
