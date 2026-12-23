// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useCallback } from 'react'
import { ReviewBody } from '../components/review/ReviewBody'
import { useReviewWindowState } from './useReviewWindowState'
import { WorktreeLabel } from '../components/review/WorktreeLabel'
import { useT } from '../i18n'
import { toolListWidth } from '../components/lib/placement/widths'

export function ReviewApp(): React.JSX.Element {
  const t = useT()
  const rx = useReviewWindowState()
  const rootRef = useCallback((el: HTMLDivElement | null) => el?.focus({ preventScroll: true }), [])
  if (rx.activeId == null)
    return (
      <div className="review-shell review-window">
        <main className="review-body">
          <p className="review-empty">{t('review.window.loading')}</p>
        </main>
      </div>
    )
  return (
    <div className="review-shell review-window" style={{ '--lt-list-w': toolListWidth('changes').css } as React.CSSProperties}>
      {}
      <header className="review-header">
        <span className="chg-title">{rx.tmOn ? t('review.window.history') : t('review.window.changes')}</span>
        {rx.worktree && <WorktreeLabel branch={rx.worktree.branch} />}
      </header>
      <div className="review-view" ref={rootRef} tabIndex={-1}>
        <ReviewBody rx={rx} />
      </div>
    </div>
  )
}
