// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { stripPageNotes } from '@shared/page-notes'
import { splitTerminalOutput } from '@shared/terminal-output'
import type { QueuedPrompt, ThreadItem } from '../types'
import { appendItem } from '../helpers'
import { trackSteer } from '../steer-state'
import type { StoreGet, StoreSet } from './kit'
import { requestRise, requestSnap } from './thread-snap'

type UserItem = Extract<ThreadItem, { role: 'user' }>

export const ownText = (text: string) => splitTerminalOutput(stripPageNotes(text))

export function showUserRow(set: StoreSet, get: StoreGet, sid: string, shown: { row: UserItem; steer?: QueuedPrompt | undefined }): void {
  const { row, steer } = shown
  const steps = get().plans[sid]
  if (steps?.length && steps.every((p) => p.status === 'done')) get().clearPlans(sid)
  appendItem(set, sid, row)
  set((s) => ({ ...requestSnap(s, sid), ...(steer ? {} : requestRise(s, sid, row.id)) }))
  if (steer) set((s) => trackSteer(s, sid, row.id, steer))
}
