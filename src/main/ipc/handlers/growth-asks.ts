// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { app } from 'electron'
import type { QuitAnswer } from '@shared/protocol'
import type { HandlerContext, HandlersFor } from '../handler-context'

export function growthAskHandlers(ctx: HandlerContext): HandlersFor<'answerQuitAsk'> {
  return {
    answerQuitAsk: async (answer: QuitAnswer | null) => {
      ctx.asks.answerQuit(answer)
      ctx.quit.confirm()
      app.quit()
    }
  }
}
