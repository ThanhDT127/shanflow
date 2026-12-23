// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export const QUIT_CHOICES = ['sign_in', 'not_sure', 'missing', 'just_trying', 'other'] as const
export type QuitChoice = (typeof QUIT_CHOICES)[number]

export const ASK_TEXT_MAX = 1000

export interface QuitAnswer {
  choice: QuitChoice
  text?: string
}

export interface GrowthAskApi {
  answerQuitAsk(answer: QuitAnswer | null): Promise<void>
}
