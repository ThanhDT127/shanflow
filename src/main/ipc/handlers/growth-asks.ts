// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { app } from 'electron'
import type { QuitAnswer, StarAskStep } from '@shared/protocol'
import type { HandlerContext, HandlersFor } from '../handler-context'

export function growthAskHandlers(ctx: HandlerContext): HandlersFor<'starAsk' | 'answerQuitAsk'> {
  return {
    starAsk: async (step: StarAskStep) => ctx.asks.starAsk(step),
    answerQuitAsk: async (answer: QuitAnswer | null) => {
      ctx.asks.answerQuit(answer)
      ctx.quit.confirm()
      app.quit()
    }
  }
}
