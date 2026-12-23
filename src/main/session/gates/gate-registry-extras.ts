// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { QuestionAnswer } from '@shared/protocol'
import type { AnsweredQuestionStore, ExternalUrlOpener, NestRecordStore, UsageCounter } from '../../ports'

export interface GateRegistryExtras {
  onGateSettled?: (sessionId: string, requestId: string) => void
  urlOpener?: ExternalUrlOpener | undefined
  nestRecords?: NestRecordStore | undefined
  answeredQuestions?: AnsweredQuestionStore | undefined
  usage?: UsageCounter | undefined
  deadlineMs?: number | undefined
  sendPrompt: (sessionId: string, prompt: string) => Promise<unknown>
  sendOwnPrompt: (sessionId: string, text: string, answer: QuestionAnswer) => void
  acceptEdits?: (sessionId: string) => void
}
