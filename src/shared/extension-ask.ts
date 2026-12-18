// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ActionCard } from '@shared/protocol'
import { isExtensionMiss } from '@shared/extension-miss'

export const EXTENSION_CONNECTED_NOTE = "The user's browser is connected now: repeat the call."
export const EXTENSION_IN_APP_NOTE =
  "The user chose the app's built-in browser: use the Browser tools instead for the rest of this session."
export const EXTENSION_IN_APP_AGAIN =
  "The user's browser isn't used in this conversation: the user chose the app's built-in browser. Use the Browser tools instead."

export type ExtensionAskRecord = 'connected' | 'in-app'

export function extensionAskRecord(card: Pick<ActionCard, 'tool' | 'status' | 'resultLabel'>, output: string): ExtensionAskRecord | undefined {
  if (!isExtensionMiss(card, output)) return undefined
  const text = `${output}\n${card.resultLabel ?? ''}`
  if (text.includes(EXTENSION_CONNECTED_NOTE)) return 'connected'
  if (text.includes(EXTENSION_IN_APP_NOTE)) return 'in-app'
  return undefined
}
