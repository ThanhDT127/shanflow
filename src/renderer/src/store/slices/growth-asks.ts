// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { QuitAnswer, StarAskStep } from '@shared/protocol'
import type { EventHandlers, Slice } from './kit'

const api = window.api

export interface GrowthAskSlice {
  starAsk: string | null
  quitAsk: boolean

  starAskStep(step: StarAskStep): void
  answerQuitAsk(answer: QuitAnswer | null): void
}

export const createGrowthAskSlice: Slice<GrowthAskSlice> = (set) => ({
  starAsk: null,
  quitAsk: false,

  starAskStep: (step) => {
    if (step !== 'shown') set({ starAsk: null })
    api.starAsk(step).catch(() => {})
  },
  answerQuitAsk: (answer) => {
    set({ quitAsk: false })
    api.answerQuitAsk(answer).catch(() => {})
  }
})

export const growthAskEvents: EventHandlers<'star.ask' | 'quit.ask'> = {
  'star.ask': (set, _get, e) => set({ starAsk: e.sessionId }),
  'quit.ask': (set) => set({ quitAsk: true })
}
