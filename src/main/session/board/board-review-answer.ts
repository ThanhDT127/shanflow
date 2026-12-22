// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardReviewNote } from '@shared/protocol'
import type { BoardReviewEnded } from '@shared/board/board-rules'
import type { Ports } from '../../ports'
import type { MessageHub } from '../messaging/messaging-delivery'

export interface BoardReviewAnswerDeps {
  readonly messages: Pick<MessageHub, 'deliverBoardReview'>
  readonly ports: Pick<Ports, 'sessionStore'>
}

function reviewWords(ended: BoardReviewEnded): string {
  const by = ended.by.kind === 'user' ? { who: 'The user', whose: 'Their' } : { who: ended.by.name, whose: `${ended.by.name}'s` }
  const verb = ended.verdict === 'approved' ? 'approved' : 'sent back'
  const comment = ended.comment ? ` ${by.whose} comment: "${ended.comment}".` : ''
  const after =
    ended.verdict === 'sent_back'
      ? "It's In progress again."
      : ended.nextStageName
        ? `It moved to ${ended.nextStageName}, To do.`
        : "It's done."
  return `${by.who} ${verb} ${ended.stageName} on #${ended.itemNumber} "${ended.itemTitle}".${comment} ${after}`
}

function reviewNote(ended: BoardReviewEnded): BoardReviewNote {
  return {
    itemNumber: ended.itemNumber,
    stageName: ended.stageName,
    verdict: ended.verdict,
    by: ended.by,
    ...(ended.nextStageName ? { nextStage: ended.nextStageName } : {}),
    ...(ended.comment ? { comment: ended.comment } : {})
  }
}

export function answerBoardReview(deps: BoardReviewAnswerDeps, ended: BoardReviewEnded): string | undefined {
  const finisher = ended.finishedBy.kind === 'session' ? deps.ports.sessionStore.getSession(ended.finishedBy.sessionId) : undefined
  if (!finisher) return undefined
  deps.messages.deliverBoardReview(finisher.id, { words: reviewWords(ended), note: reviewNote(ended) })
  return finisher.title
}
