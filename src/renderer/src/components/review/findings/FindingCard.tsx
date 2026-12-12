// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { findingMeta, fixMessage, PRIORITY_WORDS } from '@shared/code-review'
import { withCode } from '../../lib/withCode'
import { dismissFinding, sendCodeReview } from '../../thread/review/code-reviews'
import { FindingMark } from '../../thread/review/FindingRow'
import { FindingGlyph } from '../../changes/FindingCount'
import { stepFinding, type ChangesFinding } from '../../changes/findings'
import { DoneDisc, focusReader } from './FindingsBar'
import type { FindingsView } from './useFindingsView'
import { useT } from '../../../i18n'
import { Button } from '../../controls'

function DoneCard({ it }: { it: ChangesFinding }) {
  const t = useT()
  const fixed = it.status === 'fixed'
  return (
    <div className="crc-card done">
      {fixed ? <DoneDisc /> : <FindingMark status={it.status} />}
      <span className="crc-ft">{it.title}</span>
      <span className="crc-sp" />
      <span>{fixed ? t('review.finding.done.fixed') : t('review.finding.done.noChange')}</span>
    </div>
  )
}

export function FindingCard({
  it,
  v,
  sessionId,
  onPick
}: {
  it: ChangesFinding
  v: FindingsView
  sessionId: string
  onPick: (id: string) => void
}) {
  const t = useT()
  if (it.status === 'fixed' || it.status === 'no_change_needed') return <DoneCard it={it} />
  if (it.status === 'fixing')
    return (
      <div className="crc-card fixing">
        <div className="crc-h">
          <FindingGlyph fixing />
          <span className="crc-ft">{it.title}</span>
        </div>
        <span className="crc-st">{t('review.finding.fixingNote')}</span>
      </div>
    )
  const key = v.review.key
  const meta = findingMeta(it)
  const dismiss = (e: React.MouseEvent<HTMLButtonElement>): void => {
    focusReader(e.currentTarget)
    const next = stepFinding(v.items, it.id, 1) ?? stepFinding(v.items, it.id, -1)
    if (next) onPick(next)
    dismissFinding(key, it.id)
  }
  const fix = (e: React.MouseEvent<HTMLButtonElement>): void => {
    focusReader(e.currentTarget)
    sendCodeReview(sessionId, key, fixMessage([it]), 'fix')
  }
  return (
    <div className="crc-card">
      <div className="crc-h">
        <FindingGlyph />
        <span className="crc-ft">
          {it.priority !== undefined && (
            <span className={`crc-rk${it.priority === 0 ? ' p0' : ''}`}>{PRIORITY_WORDS[it.priority]}</span>
          )}
          {it.title}
        </span>
      </div>
      <div className="crc-fs">{withCode(it.summary)}</div>
      {it.failure && <div className="crc-fail">{withCode(it.failure)}</div>}
      {meta && <div className="crc-meta">{meta}</div>}
      <div className="crc-acts">
        {v.known && !v.away && (
          <Button small onClick={fix}>
            {t('review.finding.fix')}
          </Button>
        )}
        <Button small onClick={dismiss}>
          {t('review.finding.dismiss')}
        </Button>
      </div>
      {v.away && <div className="crc-away">{t('review.finding.switchTo', { branch: v.away })}</div>}
    </div>
  )
}
