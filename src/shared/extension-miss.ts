// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ActionCard } from '@shared/protocol'
import { CHROME_EXT_TOOL_PREFIX } from '@shared/tool-kind'

export const EXTENSION_UNAVAILABLE =
  "The user's browser isn't connected: the ShanFlow extension isn't running in it. The user needs ShanFlow's extension in their browser and Use your browser on in Settings → Project → Browser; or use the app's built-in browser instead."

export function isExtensionMiss(card: Pick<ActionCard, 'tool' | 'status' | 'resultLabel'>, output: string): boolean {
  if (card.status !== 'error' || !card.tool?.startsWith(CHROME_EXT_TOOL_PREFIX)) return false
  return output.includes(EXTENSION_UNAVAILABLE) || !!card.resultLabel?.includes(EXTENSION_UNAVAILABLE)
}
