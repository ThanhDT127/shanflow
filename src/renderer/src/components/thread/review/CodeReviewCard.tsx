// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState, type ReactNode } from 'react'
import type { CodeReview, CodeReviewItem, CodeReviewTarget } from '@shared/protocol'
import { findingMeta, fixMessage, reviewSentence } from '@shared/code-review'
import { CodeReviewGlyph } from '../../icons'
import { withCode } from '../../lib/withCode'
import { SeatToggle } from '../gates/QuestionPrompt'
import { useThreadSession } from '../thread-engine'
import { useStore } from '../../../store'
import { dismissFinding, dismissedFlag, restoreDismissed, sendCodeReview, tally, useThreadReviews } from './code-reviews'
import { getT, useT } from '../../../i18n'
import { useAwayBranch } from './away'
import { FindingRow } from './FindingRow'
import { Button } from '../../controls'

function targetWords(target: CodeReviewTarget | undefined): string[] {
  if (!target) return []
  if (target.kind === 'uncommitted') return [getT()('thread.start.target.uncommitted')]
  return [target.kind === 'branch' ? target.branch : getT()('thread.start.target.commit', { sha: target.sha.slice(0, 7) })]
}

const isLeft = (it: CodeReviewItem): boolean =>
  it.status === 'open' || it.status === 'skipped' || it.status === 'fixing'

function Head({ aside, icon, toggle }: { aside: string[]; icon?: ReactNode; toggle?: ReactNode }) {
  const t = useT()
  return (
    <div className="cr-h">
      {icon ?? <CodeReviewGlyph />}
      {t('thread.review.title')}
      {aside.length > 0 && <span className="cr-aside">· {aside.join(' · ')}</span>}
      {toggle}
    </div>
  )
}

function Clean() {
  const tick = (
    <svg className="ic ok" viewBox="0 0 16 16" fill="none" strokeWidth={1.4} aria-hidden="true">
      <circle cx="8" cy="8" r="6" />
      <path d="M5.3 8.2l1.8 1.8 3.6-3.8" />
    </svg>
  )
  return <Head aside={[getT()('thread.review.clean')]} icon={tick} />
}

interface CardState {
  shown: CodeReviewItem[]
  gone: number
  left: CodeReviewItem[]
  fixing: number
  shut: boolean
  again: boolean
  aside: string[]
}

function cardState(review: CodeReview, dismissed: readonly string[], latest: boolean): CardState {
  const shown = review.items.filter((it) => !dismissed.includes(dismissedFlag(review.key, it.id)))
  const gone = review.items.length - shown.length
  const left = shown.filter(isLeft)
  const fixing = shown.filter((it) => it.status === 'fixing').length
  const shut = !latest || left.length === 0
  const t = getT()
  const count =
    fixing > 0
      ? t('thread.review.fixingOf', { n: fixing, total: shown.length })
      : left.length < shown.length
        ? t('thread.review.leftOf', { n: left.length, total: shown.length })
        : t('thread.review.findings', { count: shown.length })
  const aside = shut ? [tally(shown, gone)] : [...targetWords(review.target), count]
  return { shown, gone, left, fixing, shut, again: latest && shut && review.items.length > 0, aside }
}

export function CodeReviewCard({ reviewKey, hold }: { reviewKey?: string | undefined; hold?: boolean }) {
  return reviewKey ? <Card reviewKey={reviewKey} hold={hold} /> : null
}

function Card({ reviewKey, hold }: { reviewKey: string; hold?: boolean | undefined }) {
  const t = useT()
  const sessionId = useThreadSession()
  const { reviews, dismissed } = useThreadReviews(sessionId)
  const review = reviews.find((r) => r.key === reviewKey)
  const { away, known } = useAwayBranch(sessionId, review?.target)
  const [listOpen, setListOpen] = useState<boolean>()
  if (!review) return null
  const st = cardState(review, dismissed, reviews.at(-1) === review)
  const list = listOpen ?? !st.shut
  const quiet = (st.shut && !st.again) || !review.items.length
  const send = (text: string, what: string): void => sendCodeReview(sessionId, review.key, text, what)
  const walk = (id?: string): void =>
    void useStore.getState().walkFindings(sessionId, { ...review, items: st.shown }, id)
  return (
    <div
      className={`dc cr-card${quiet ? ' shut' : ''}${hold ? ' drain-hold' : ''}`}
      role="group"
      aria-label={t('thread.review.title')}
      data-review-key={review.key}
    >
      {review.items.length ? (
        <Head aside={st.aside} toggle={<SeatToggle shut={!list} onToggle={() => setListOpen(!list)} />} />
      ) : (
        <Clean />
      )}
      {list && review.items.length > 0 && (
        <ReviewList review={review} st={st} canFix={known && !away && !st.fixing} away={away} send={send} walk={walk} />
      )}
      {!st.shut && <CardActions st={st} away={away} canFix={known} send={send} walk={walk} />}
      {st.again && (
        <div className="dc-acts">
          <Button onClick={() => send(reviewSentence(review.target ?? UNCOMMITTED), 'again')}>
            {t('thread.review.again')}
          </Button>
        </div>
      )}
    </div>
  )
}

const UNCOMMITTED: CodeReviewTarget = { kind: 'uncommitted' }

type Send = (text: string, what: string) => void
type Walk = (id?: string) => void

function CardActions({
  st,
  away,
  canFix,
  send,
  walk
}: {
  st: CardState
  away: string | undefined
  canFix: boolean
  send: Send
  walk: Walk
}) {
  const t = useT()
  return (
    <>
      {away && <p className="cr-foot">{t('thread.review.switchTo', { branch: away })}</p>}
      <div className="dc-acts">
        {canFix && !away && !st.fixing && (
          <Button variant="primary" onClick={() => send(fixMessage(st.left), 'fix-all')}>
            {t(st.left.length < st.shown.length ? 'thread.review.fix' : 'thread.review.fixAll')}
          </Button>
        )}
        <Button onClick={() => walk()}>{t('thread.review.walk')}</Button>
      </div>
    </>
  )
}

function ReviewList({
  review,
  st,
  canFix,
  away,
  send,
  walk
}: {
  review: CodeReview
  st: CardState
  canFix: boolean
  away: string | undefined
  send: Send
  walk: Walk
}) {
  const t = useT()
  const [openId, setOpenId] = useState<string>()
  const acts = (it: CodeReviewItem): boolean => !st.shut && it.status !== 'fixing' && isLeft(it)
  return (
    <div className="cr-list">
      {st.shown.map((it) => (
        <FindingRow
          key={it.id}
          item={it}
          away={away}
          open={openId === it.id}
          onToggle={() => setOpenId(openId === it.id ? undefined : it.id)}
        >
          <Finding item={it}>
            {acts(it) && (
              <>
                {canFix && st.shown.length > 1 && (
                  <Button small onClick={() => send(fixMessage([it]), 'fix')}>
                    {t('thread.review.fix')}
                  </Button>
                )}
                <Button small onClick={() => walk(it.id)}>
                  {t('thread.review.showInDiff')}
                </Button>
                <Button small onClick={() => dismissFinding(review.key, it.id)}>
                  {t('thread.elicit.dismiss')}
                </Button>
              </>
            )}
          </Finding>
        </FindingRow>
      ))}
      {st.gone > 0 && (
        <button className="cr-gone" onClick={() => restoreDismissed(review.key)}>
          {t('thread.review.n.dismissed', { count: st.gone })}
        </button>
      )}
    </div>
  )
}

function Finding({ item, children }: { item: CodeReview['items'][number]; children?: ReactNode }) {
  const meta = findingMeta(item)
  return (
    <div className={`cr-x${item.priority !== undefined ? ' pri' : ''}`}>
      <div>{withCode(item.summary)}</div>
      {item.failure && <div className="cr-fail">{withCode(item.failure)}</div>}
      {(children || meta) && (
        <div className="dc-acts">
          {children}
          {meta && <span className="cr-meta">{meta}</span>}
        </div>
      )}
    </div>
  )
}
