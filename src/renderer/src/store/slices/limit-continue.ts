// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ThreadItem } from '../thread-types'
import { trace } from '../../components/lib/trace'
import { userBubble } from '../steer-state'
import { requestRise, requestSnap } from './thread-snap'
import type { EventHandlers } from './kit'

const evlog = trace('event')

const isWall = (it: ThreadItem): boolean => it.role === 'notice' && it.notice.kind === 'failed' && !!it.notice.planLimit

function stampLatestWall(items: ThreadItem[], at: number): ThreadItem[] {
  const i = items.findLastIndex(isWall)
  const wall = items[i]
  if (wall?.role !== 'notice' || wall.notice.kind !== 'failed') return items
  const next = [...items]
  next[i] = { ...wall, notice: { ...wall.notice, autoContinuedAt: at } }
  return next
}

export const limitContinueEvents: EventHandlers<'limit.autoContinued'> = {
  'limit.autoContinued': (set, get, e) => {
    const sid = e.sessionId
    evlog('limit.autoContinued', { sid, at: e.at })
    const items = get().threads[sid]
    if (items === undefined) return
    const bubble = userBubble(e.clientMsgId, { text: e.text }, false)
    set((s) => ({
      threads: { ...s.threads, [sid]: [...stampLatestWall(items, e.at), bubble] },
      ...requestSnap(s, sid),
      ...requestRise(s, sid, e.clientMsgId)
    }))
  }
}
