// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { State } from '../types'
import { without } from '../session-sweep'
import type { Slice } from './kit'

export type SentWord = 'sent' | 'queued'

export interface ThreadSnapSlice {
  snapRequests: Record<string, number>
  rises: Record<string, { id: string; n: number } | undefined>
  sends: Record<string, { n: number; word?: SentWord | undefined; jumps: boolean } | undefined>
  jumpNext: Record<string, true>
}

export const createThreadSnapSlice: Slice<ThreadSnapSlice> = () => ({ snapRequests: {}, rises: {}, sends: {}, jumpNext: {} })

export const requestSnap = (s: State, sid: string): Pick<State, 'snapRequests'> => ({
  snapRequests: { ...s.snapRequests, [sid]: (s.snapRequests[sid] ?? 0) + 1 }
})

export const requestRise = (s: State, sid: string, id: string): Pick<State, 'rises'> => ({
  rises: { ...s.rises, [sid]: { id, n: (s.rises[sid]?.n ?? 0) + 1 } }
})

export function markSend(s: State, sid: string, sent?: SentWord): Pick<State, 'sends' | 'jumpNext'> {
  const jumps = !!s.jumpNext[sid]
  return {
    sends: { ...s.sends, [sid]: { n: (s.sends[sid]?.n ?? 0) + 1, word: jumps ? undefined : sent, jumps } },
    jumpNext: without(s.jumpNext, sid)
  }
}

export const jumpOnNextSend = (s: State, sid: string): Pick<State, 'jumpNext'> => ({ jumpNext: { ...s.jumpNext, [sid]: true } })
