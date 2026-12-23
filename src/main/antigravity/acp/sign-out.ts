// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { AGY_LOGOUT_CMD, AGY_SIGN_OUT_CHECKS_MS } from '@shared/antigravity'
import type { EngineState } from '@shared/protocol'
import type { SignInTerminal } from '../../ports'
import { agyPrompt, type ScreenTimings } from './agy-screen'
import { sleep } from './stop'

export interface SignOutTimings extends ScreenTimings {
  enterMs: number
  checkAfterMs: readonly number[]
}

export const SIGN_OUT_TIMINGS: SignOutTimings = { pollMs: 250, quietMs: 1500, maxWaitMs: 15_000, answerMs: 120_000, enterMs: 300, checkAfterMs: AGY_SIGN_OUT_CHECKS_MS }

export type SignOutOutcome = 'signed-out' | 'still-signed-in' | 'unanswered' | 'closed'

export async function typeSignOut(term: SignInTerminal, check: () => Promise<EngineState>, t: SignOutTimings = SIGN_OUT_TIMINGS): Promise<SignOutOutcome> {
  const prompt = await agyPrompt(term, t)
  if (prompt !== 'ready') return prompt
  term.type(AGY_LOGOUT_CMD)
  await sleep(t.enterMs)
  term.type('\r')
  for (const wait of t.checkAfterMs) {
    await sleep(wait)
    if (term.shown() === null) return 'closed'
    if ((await check()) === 'signed-out') return 'signed-out'
  }
  return 'still-signed-in'
}
