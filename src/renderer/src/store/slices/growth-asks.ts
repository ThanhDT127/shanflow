// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { QuitAnswer } from '@shared/protocol'
import type { EventHandlers, Slice } from './kit'

const api = window.api

export interface GrowthAskSlice {
  quitAsk: boolean

  answerQuitAsk(answer: QuitAnswer | null): void
}

export const createGrowthAskSlice: Slice<GrowthAskSlice> = (set) => ({
  quitAsk: false,

  answerQuitAsk: (answer) => {
    set({ quitAsk: false })
    api.answerQuitAsk(answer).catch(() => {})
  }
})

export const growthAskEvents: EventHandlers<'quit.ask'> = {
  'quit.ask': (set) => set({ quitAsk: true })
}
