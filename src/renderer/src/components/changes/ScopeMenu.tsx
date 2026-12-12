// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, useState } from 'react'
import type { BranchInfo, GitCommit } from '@shared/protocol'
import { tipAgo } from './BranchMenu'
import { FilterField } from '../lib/FilterField'
import { FactDot } from '../lib/FactDot'
import type { HistoryVM } from '../../review/history/historyModel'
import { CommitPicker } from '../../review/history/CommitPicker'
import type { LastTurnChanges, ReviewScope } from './ScopeChip'
import { useT } from '../../i18n'

export type Answer = 'working' | 'turn' | 'base' | 'branch' | 'history'

function LastTurnRow({
  turn,
  on,
  onPick
}: {
  turn: LastTurnChanges
  on: boolean
  onPick: () => void
}): React.JSX.Element {
  const t = useT()
  const delta = [turn.additions > 0 && `+${turn.additions}`, turn.deletions > 0 && `−${turn.deletions}`]
    .filter(Boolean)
    .join(' ')
  return (
    <button className="sp-row" role="menuitemradio" aria-checked={on} onClick={onPick}>
      <svg className="sp-tick" viewBox="0 0 12 12" fill="none" strokeWidth={1.6}>
        <path d="M2 6.5L4.8 9 10 3.5" />
      </svg>
      {t('review.scope.lastTurn')}
      <span className="sp-sub">
        {t('common.fileCount', { count: turn.files })}
        {delta && <FactDot />}
        {delta}
      </span>
    </button>
  )
}

function HistoryRow({ on, onPick }: { on: boolean; onPick: () => void }): React.JSX.Element {
  const t = useT()
  return (
    <>
      <div className="sp-sep" role="separator" />
      <button className="sp-row" role="menuitemradio" aria-checked={on} onClick={onPick}>
        <svg className="sp-tick" viewBox="0 0 12 12" fill="none" strokeWidth={1.6}>
          <path d="M2 6.5L4.8 9 10 3.5" />
        </svg>
        {t('review.scope.history')}<span className="sp-sub">{t('review.scope.commits')}</span>
        <svg className="sp-chev" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <path d="M4.5 2.5 8 6l-3.5 3.5" />
        </svg>
      </button>
    </>
  )
}

export function BackRow({ onBack }: { onBack: () => void }): React.JSX.Element {
  const t = useT()
  return (
    <button className="sp-back" onClick={onBack}>
      <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
        <path d="M7.5 2.5 4 6l3.5 3.5" />
      </svg>
      {t('common.back')}
    </button>
  )
}

const TICK = (
  <svg className="sp-tick" viewBox="0 0 12 12" fill="none" strokeWidth={1.6}>
    <path d="M2 6.5L4.8 9 10 3.5" />
  </svg>
)

export function BranchesView({ sessionId, scope, onPick }: { sessionId: string; scope: ReviewScope; onPick: (base: string) => void }): React.JSX.Element {
  const t = useT()
  const [branches, setBranches] = useState<BranchInfo[] | null>(null)
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    searchRef.current?.focus()
    window.api
      .listBranches(sessionId)
      .then(setBranches)
      .catch(() => setBranches([]))
  }, [sessionId])
  const q = query.trim().toLowerCase()
  const hits = (branches ?? []).filter((b) => b.name.toLowerCase().includes(q))
  const on = (name: string): boolean => scope.kind === 'branch' && !scope.branch && scope.base === name
  return (
    <>
      <FilterField
        icon
        className="branch-search"
        ref={searchRef}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t('review.branch.find.placeholder')}
        aria-label={t('review.branch.find.label')}
      />
      <div className="branch-list">
        {branches == null ? (
          <div className="b-empty">{t('review.branch.loading')}</div>
        ) : hits.length === 0 ? (
          <div className="b-empty">{t('review.branch.noMatch')}</div>
        ) : (
          hits.map((b) => (
            <button
              key={b.name}
              className={`brow${on(b.name) ? ' on' : ''}`}
              role="menuitemradio"
              aria-checked={on(b.name)}
              onClick={() => onPick(b.name)}
            >
              <svg className="tick" viewBox="0 0 12 12" fill="none" strokeWidth={1.6}>
                <path d="M2 6.5L4.8 9 10 3.5" />
              </svg>
              {b.name}
              <span className="meta">{b.isDefault ? t('review.branch.default') : tipAgo(b.lastCommitAt, t)}</span>
            </button>
          ))
        )}
      </div>
    </>
  )
}

interface ModesProps {
  answer: Answer
  base?: string | undefined
  turn?: LastTurnChanges | null | undefined
  history: boolean
  onWorking: () => void
  onTurn?: (() => void) | undefined
  onBase: (base: string) => void
  onBranches: () => void
  onCommits: () => void
}

export function ModesView({ answer, base, turn, history, onWorking, onTurn, onBase, onBranches, onCommits }: ModesProps): React.JSX.Element {
  const t = useT()
  return (
    <div className="sp-modes">
      <button className="sp-row" role="menuitemradio" aria-checked={answer === 'working'} onClick={onWorking}>
        {TICK}
        {t('review.scope.uncommitted')}
      </button>
      {turn != null && onTurn && <LastTurnRow turn={turn} on={answer === 'turn'} onPick={onTurn} />}
      {base != null && (
        <button className="sp-row" role="menuitemradio" aria-checked={answer === 'base'} onClick={() => onBase(base)}>
          {TICK}
          {t('review.scope.vs', { base })}
          <span className="sp-sub">{t('review.scope.branchSub')}</span>
        </button>
      )}
      <button className="sp-row" role="menuitemradio" aria-checked={answer === 'branch'} onClick={onBranches}>
        {TICK}
        {t('review.scope.compareBranch')}
        <svg className="sp-chev" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <path d="M4.5 2.5 8 6l-3.5 3.5" />
        </svg>
      </button>
      {history && <HistoryRow on={answer === 'history'} onPick={onCommits} />}
    </div>
  )
}

export function CommitsView({ history, onPick }: { history: HistoryVM; onPick: (c: GitCommit) => void }): React.JSX.Element {
  const t = useT()
  return (
    <CommitPicker
      page={history.state ?? { commits: [], more: false, loading: true, loaded: false }}
      shown={history.state?.shown?.hash}
      empty={t('review.door.noCommits')}
      onMore={history.more}
      onPick={onPick}
    />
  )
}
