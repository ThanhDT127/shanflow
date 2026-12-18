// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent, AgentQuestion, HistoryItem, QuestionAnswer } from '@shared/protocol'
import { maskSecretAnswers, replyText } from '@shared/question-mask'
import type { AnsweredQuestionEntry } from '../../ports'

interface Asked {
  questions: AgentQuestion[]
  sending: string[][] | null
}

export interface AsyncAnswerOut {
  send(sessionId: string, text: string, answer: QuestionAnswer): void
  record(sessionId: string, entry: AnsweredQuestionEntry): void
  count(kind: 'question.answered' | 'question.dismissed'): void
}

export interface AnsweredQuestion {
  sessionId: string
  answers: string[][] | null
}

export class AsyncQuestions {
  private readonly open = new Map<string, Map<string, Asked>>()

  public constructor(
    private readonly emit: (event: AgentEvent) => void,
    private readonly out: AsyncAnswerOut
  ) {}

  public asked(sessionId: string, requestId: string, questions: AgentQuestion[]): void {
    this.of(sessionId).set(requestId, { questions, sending: null })
  }

  public answer(sessionId: string, requestId: string, answers: string[][] | null): AnsweredQuestion | undefined {
    const open = this.open.get(sessionId)
    const asked = open?.get(requestId)
    if (!asked || asked.sending) return undefined
    const at = Date.now()
    if (!answers) {
      open!.delete(requestId)
      this.out.record(sessionId, { toolUseId: requestId, questions: asked.questions, answers: null, at })
      this.out.count('question.dismissed')
      this.emit({ type: 'gate.answered', sessionId, requestId, answer: { kind: 'question', answers: null } })
      return { sessionId, answers: null }
    }
    const masked = maskSecretAnswers(asked.questions, answers)!
    asked.sending = masked
    try {
      this.out.send(sessionId, replyText(asked.questions, answers), { questions: asked.questions, answers: masked })
    } catch (err) {
      asked.sending = null
      throw err
    }
    this.out.record(sessionId, { toolUseId: requestId, questions: asked.questions, answers: masked, at })
    this.out.count('question.answered')
    return { sessionId, answers: masked }
  }

  public replied(sessionId: string): void {
    const open = this.open.get(sessionId)
    if (!open) return
    this.open.delete(sessionId)
    for (const [requestId, { sending }] of open) {
      if (sending) this.emit({ type: 'gate.answered', sessionId, requestId, answer: { kind: 'question', answers: sending } })
      else this.emit({ type: 'gate.cancelled', sessionId, requestId, reason: 'replied' })
    }
  }

  public drop(sessionId: string): void {
    this.open.delete(sessionId)
  }

  public seed(sessionId: string, items: HistoryItem[]): void {
    for (const item of items) {
      if (item.kind !== 'question' || item.replied || item.answers !== undefined) continue
      if (this.open.get(sessionId)?.has(item.id)) continue
      this.asked(sessionId, item.id, item.questions)
    }
  }

  private of(sessionId: string): Map<string, Asked> {
    const known = this.open.get(sessionId)
    if (known) return known
    const fresh = new Map<string, Asked>()
    this.open.set(sessionId, fresh)
    return fresh
  }
}
