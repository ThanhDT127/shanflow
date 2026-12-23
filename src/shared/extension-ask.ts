// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ActionCard } from '@shared/protocol'
import { isExtensionMiss } from '@shared/extension-miss'
import { CHROME_EXT_TOOL_PREFIX } from '@shared/tool-kind'

export const EXTENSION_CONNECTED_NOTE = "The user's browser is connected now: repeat the call."
export const EXTENSION_IN_APP_NOTE =
  "The user chose the app's built-in browser: use the Browser tools instead for the rest of this session."
export const EXTENSION_IN_APP_AGAIN =
  "The user's browser isn't used in this conversation: the user chose the app's built-in browser. Use the Browser tools instead."

export const EXTENSION_NOT_CHOSEN_NOTE =
  "The user didn't choose which of their browsers this session may use. Use the Browser tools instead, and tell the user you did."
export const profileConnectedNote = (label: string): string => `"${label}" is connected now: repeat the call.`
export const profileChosenNote = (label: string): string => `The user chose "${label}" for this session.`
export const profileChosenRepeatNote = (label: string): string => `The user chose "${label}" for this session: repeat the call.`

export type ExtensionAskRecord = 'connected' | 'in-app' | { connected: string } | { uses: string }

export function extensionAskRecord(card: Pick<ActionCard, 'tool' | 'status' | 'resultLabel'>, output: string): ExtensionAskRecord | undefined {
  const text = `${output}\n${card.resultLabel ?? ''}`
  if (!isExtensionMiss(card, output)) return chosen(card, output)
  if (text.includes(EXTENSION_CONNECTED_NOTE)) return 'connected'
  if (text.includes(EXTENSION_IN_APP_NOTE)) return 'in-app'
  const connected = /"([^\n]+)" is connected now: repeat the call\./.exec(text)?.[1]
  if (connected) return { connected }
  const uses = /The user chose "([^\n]+)" for this session: repeat the call\./.exec(text)?.[1]
  return uses ? { uses } : undefined
}

function chosen(card: Pick<ActionCard, 'tool'>, output: string): ExtensionAskRecord | undefined {
  if (!card.tool?.startsWith(CHROME_EXT_TOOL_PREFIX)) return undefined
  const uses = /(?:^|\n)The user chose "([^\n]+)" for this session\.$/.exec(output)?.[1]
  return uses ? { uses } : undefined
}
