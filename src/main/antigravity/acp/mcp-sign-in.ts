// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { AGY_MCP_CMD } from '@shared/antigravity'
import type { SignInTerminal } from '../../ports'
import { agyPrompt, type PromptWait, type ScreenTimings } from './agy-screen'
import { SIGN_OUT_TIMINGS } from './sign-out'

export async function typeMcp(term: SignInTerminal, t: ScreenTimings = SIGN_OUT_TIMINGS): Promise<Exclude<PromptWait, 'ready'> | 'typed'> {
  const prompt = await agyPrompt(term, t)
  if (prompt !== 'ready') return prompt
  term.type(AGY_MCP_CMD)
  return 'typed'
}
