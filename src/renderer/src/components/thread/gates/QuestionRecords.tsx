// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentQuestion } from '@shared/protocol'
import type { ThreadItem } from '../../../store'
import { SECRET_MASK } from '@shared/question-mask'
import { FactDot } from '../../lib/FactDot'
import { DcRecord } from './DecisionCard'
import { AnswerCard } from './AnswerCard'
import { getT, useT } from '../../../i18n'

export type QuestionItem = Extract<ThreadItem, { role: 'question' }>

export const plural = (n: number): string => getT()('thread.question.count', { count: n })

const shownAnswer = (q: AgentQuestion, a: string): string =>
  q.secret ? SECRET_MASK : q.options.some((o) => o.label === a) ? a : `“${a}”`

export const shownAnswers = (q: AgentQuestion, answers: string[]): string =>
  answers.map((a) => shownAnswer(q, a)).join(', ')

export function AskedRow({ item }: { item: QuestionItem }) {
  const t = useT()
  const n = item.questions.length
  return (
    <div className="act asked">
      <div className="act-h">
        <svg
          className="act-tool"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.4}
          aria-hidden="true"
        >
          <path d="M5.8 6a2.2 2.2 0 114.4.6c-.5 1-1.7 1.2-2.2 2.2v.7M8 12.4v.1" />
          <circle cx="8" cy="8" r="6.5" />
        </svg>
        <span className="act-verb">{t('thread.question.asked', { count: n })}</span>
      </div>
    </div>
  )
}

export function QuestionRecords({ item }: { item: QuestionItem }) {
  const t = useT()
  const n = item.questions.length
  const closed = (what: string) => (
    <div className="records">
      <DcRecord kind="question">
        {what}
        <FactDot />
        <b>{plural(n)}</b>
      </DcRecord>
    </div>
  )
  if (item.status === 'cancelled')
    return closed(t(item.cancelReason === 'resolved' ? 'thread.approval.closedByCodex' : 'thread.approval.cancelledTurnEnded'))
  const { answers } = item
  if (!answers) return closed(t(answers === undefined ? 'thread.question.answeredInReply' : 'thread.elicit.dismissed'))
  return <AnswerCard questions={item.questions} answers={answers} at={item.at} />
}
