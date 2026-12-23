// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SignInTerminal } from '../../ports'
import { sleep } from './stop'

const ASKS_TRUST = /\btrust\b.*\b(folder|project|files|workspace|directory)\b/i

export interface ScreenTimings {
  pollMs: number
  quietMs: number
  maxWaitMs: number
  answerMs: number
}

export type PromptWait = 'ready' | 'unanswered' | 'closed'

export async function agyPrompt(term: SignInTerminal, t: ScreenTimings): Promise<PromptWait> {
  let screen = await settled(term, t)
  for (let waited = screen.tookMs; screen.shown !== null && ASKS_TRUST.test(screen.shown) && waited < t.answerMs; waited += screen.tookMs) {
    screen = await settled(term, t)
  }
  if (screen.shown === null) return 'closed'
  return ASKS_TRUST.test(screen.shown) ? 'unanswered' : 'ready'
}

async function settled(term: SignInTerminal, t: ScreenTimings): Promise<{ shown: string | null; tookMs: number }> {
  let last = ''
  let still = 0
  let took = 0
  while (took < t.maxWaitMs) {
    await sleep(t.pollMs)
    took += t.pollMs
    const shown = term.shown()
    if (shown === null) return { shown, tookMs: took }
    still = shown && shown === last ? still + t.pollMs : 0
    last = shown
    if (still >= t.quietMs) return { shown, tookMs: took }
  }
  return { shown: last, tookMs: took }
}
