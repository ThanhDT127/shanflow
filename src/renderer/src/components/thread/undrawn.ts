// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { isSessionSend, isSessionStart } from '@shared/tool-kind'
import type { ThreadItem } from '../../store'
import type { ActionItem } from './units'

export const hasReceipt = ({ card, send }: ActionItem): boolean =>
  !!send || card.resultLabel === 'sent' || card.resultLabel === 'queued'

function isUndrawn(it: ThreadItem): boolean {
  if (it.role === 'assistant') return !it.compact && !it.text.trim()
  if (it.role !== 'action') return false
  if (isSessionStart(it.card.tool)) return it.card.status === 'running'
  return isSessionSend(it.card.tool) && !hasReceipt(it)
}

export const withoutUndrawn = (items: ThreadItem[]): ThreadItem[] =>
  items.some(isUndrawn) ? items.filter((it) => !isUndrawn(it)) : items
