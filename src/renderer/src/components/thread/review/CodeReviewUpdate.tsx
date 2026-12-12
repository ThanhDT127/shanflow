// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { CodeReviewCall, CodeReviewOutcome } from '@shared/protocol'
import { ToolMark } from '../../icons'
import { activateProps } from '../../lib/activate'
import { prefersReducedMotion } from '../../lib/reducedMotion'
import type { ActionItem } from '../units'
import { useThreadSession } from '../thread-engine'
import { useThreadReviews } from './code-reviews'
import type { MessageKey } from '@shared/i18n'
import { getT, useT } from '../../../i18n'

const FLASH_MS = 1600
const WORD: Record<CodeReviewOutcome, MessageKey> = {
  fixed: 'thread.review.n.fixed',
  no_change_needed: 'thread.review.n.noChange',
  skipped: 'thread.review.n.skipped'
}

export function outcomeWords(outcomes: NonNullable<CodeReviewCall['outcomes']>): string {
  return (Object.keys(WORD) as CodeReviewOutcome[])
    .map((o) => [outcomes.filter((x) => x.outcome === o).length, WORD[o]] as const)
    .filter(([n]) => n > 0)
    .map(([n, key]) => getT()(key, { count: n }))
    .join(', ')
}

export function revealReviewCard(key: string): void {
  const el = [...document.querySelectorAll<HTMLElement>('[data-review-key]')].find((e) => e.dataset.reviewKey === key)
  if (!el) return
  el.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  el.classList.add('cr-flash')
  setTimeout(() => el.classList.remove('cr-flash'), FLASH_MS)
}

export function CodeReviewUpdate({ item }: { item: ActionItem }) {
  const t = useT()
  const sessionId = useThreadSession()
  const { reviews } = useThreadReviews(sessionId)
  const key = reviews.find((r) => r.updates.includes(item.id))?.key
  const words = outcomeWords(item.card.codeReview?.outcomes ?? [])
  return (
    <div className="act cr-upd">
      <div className="act-h">
        <ToolMark kind={item.card.kind} tool={item.card.tool} />
        <span className="act-target">
          {key ? (
            <span className="cr-lk" {...activateProps(() => revealReviewCard(key))} data-tip={t('thread.review.showCard')}>
              {t('thread.review.updated')}
            </span>
          ) : (
            t('thread.review.updated')
          )}
          {words && <span className="cr-upd-n"> · {words}</span>}
        </span>
      </div>
    </div>
  )
}
