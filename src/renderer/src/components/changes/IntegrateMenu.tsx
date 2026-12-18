// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'
import type { BranchChanges, SessionWorktree } from '@shared/protocol'
import { useStore } from '../../store'
import { useDismiss } from '../lib/overlay/useDismiss'
import { ladderYield } from '../lib/overlay/useAppPopover'
import { Send } from '../icons'
import { trace } from '../lib/trace'
import { FactDot } from '../lib/FactDot'
import { useListStop } from '../lib/placement/ListStop'
import { useT } from '../../i18n'
import { richT } from '../../i18n/rich'
import { Button } from '../controls'
import './integrate.css'

const log = trace('changes')

const unresolved = (base: string): BranchChanges => ({
  summary: { files: [], additions: 0, deletions: 0, isGit: false },
  base,
  mergeBase: null
})

export function IntegrateMenu({
  sessionId,
  worktree
}: {
  sessionId: string
  worktree: SessionWorktree
}): React.JSX.Element {
  const t = useT()
  const openReview = useStore((s) => s.openReview)
  const beside = !!useListStop()?.beside
  const openReviewScoped = useStore((s) => s.openReviewScoped)
  const [open, setOpen] = useState(false)
  const [facts, setFacts] = useState<BranchChanges | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  const toggle = (): void => {
    if (open) {
      setOpen(false)
      return
    }
    log('integrate.open', { sid: sessionId, base: worktree.base })
    setOpen(true)
    setFacts(null)
    window.api
      .getBranchChanges(sessionId, worktree.base)
      .then(setFacts)
      .catch(() => setFacts(unresolved(worktree.base)))
  }

  useDismiss(open, wrapRef, () => setOpen(false), { yieldWhen: ladderYield })

  const readBranchDiff = (): void => {
    log('integrate.branch-diff', { sid: sessionId, base: worktree.base })
    setOpen(false)
    openReviewScoped(sessionId, worktree.base)
  }
  const commitAndPr = (): void => {
    log('integrate.commit-pr', { sid: sessionId })
    setOpen(false)
    void openReview('commit', beside)
  }

  const n = facts?.summary.files.length ?? 0
  return (
    <div className="int-wrap" ref={wrapRef}>
      <Button onClick={toggle} aria-haspopup="menu" aria-expanded={open}>
        {t('review.integrate.button')}
      </Button>
      {open && (
        <div className="int-pop" role="menu" aria-label={t('review.integrate.label')}>
          <div className="ip-facts">
            {facts == null ? (
              '…'
            ) : facts.mergeBase == null ? (
              <>
                {richT(t, 'review.integrate.vs', { base: <b>{worktree.base}</b> })}
                <FactDot />
                {t('review.integrate.unresolved')}
              </>
            ) : (
              <>
                {richT(t, 'review.integrate.vs', { base: <b>{worktree.base}</b> })}
                <FactDot />
                {richT(t, 'review.integrate.mergeBase', { sha: <b>{facts.mergeBase.slice(0, 7)}</b> })}
                <FactDot />
                {t('review.integrate.stats', { count: n, add: String(facts.summary.additions), del: String(facts.summary.deletions) })}
              </>
            )}
          </div>
          <button className="m-row" role="menuitem" onClick={readBranchDiff}>
            <span className="nm">{t('review.integrate.read')}</span>
            <span className="desc">{t('review.integrate.readDesc')}</span>
          </button>
          <button className="m-row" role="menuitem" onClick={commitAndPr}>
            <span className="nm">{t('review.integrate.commitPr')}</span>
            <span className="ip-egress">
              <Send />
              <span>
                {richT(t, 'review.integrate.pushes', { branch: <b>{worktree.branch}</b>, remote: <b>origin</b> })}
                <FactDot />
                {richT(t, 'review.integrate.prVs', { base: <b>{worktree.base}</b> })}
              </span>
            </span>
          </button>
          <div className="m-foot">{t('review.integrate.foot')}</div>
        </div>
      )}
    </div>
  )
}
