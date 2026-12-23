// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'
import { useDismiss } from '../lib/overlay/useDismiss'
import { trace } from '../lib/trace'
import { usage } from '../../usage'
import type { HistoryVM } from '../../review/history/historyModel'
import { BackRow, BranchesView, CommitsView, ModesView, type Answer } from './ScopeMenu'
import { useT, type T } from '../../i18n'
import { richT } from '../../i18n/rich'
import { ChevronDown } from '../icons'

const log = trace('review')

export type ReviewScope = { kind: 'working' } | { kind: 'branch'; base: string; branch?: string }

export interface LastTurnChanges {
  paths: string
  files: number
  additions: number
  deletions: number
  checkpointUuid?: string | undefined
}

function answerOf(scope: ReviewScope, base: string | undefined, turnOn: boolean, history: boolean): Answer {
  if (history) return 'history'
  if (turnOn) return 'turn'
  if (scope.kind === 'working') return 'working'
  return scope.base === base && !scope.branch ? 'base' : 'branch'
}

function chipLabel(answer: Answer, scope: ReviewScope, hash: string | undefined, t: T): React.ReactNode {
  if (answer === 'history') return richT(t, 'review.scope.commit', { sha: <code>{hash?.slice(0, 7)}</code> })
  if (answer === 'turn') return t('review.scope.lastTurn')
  if (scope.kind !== 'branch') return t('review.scope.uncommitted')
  if (!scope.branch) return t('review.scope.vs', { base: scope.base })
  return (
    <>
      <span className="sc-br">{scope.branch}</span>
      <span className="sc-vs"> {t('review.scope.vs', { base: scope.base })}</span>
    </>
  )
}

type View = 'modes' | 'branches' | 'commits'

export function ScopeChip({
  sessionId,
  scope,
  onScope,
  base,
  turn,
  turnOn,
  onTurnScope,
  history,
  tip
}: {
  sessionId: string
  scope: ReviewScope
  onScope: (scope: ReviewScope) => void
  base?: string | undefined
  turn?: LastTurnChanges | null | undefined
  turnOn?: boolean | undefined
  onTurnScope?: (() => void) | undefined
  history?: HistoryVM | undefined
  tip?: string | undefined
}): React.JSX.Element {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<View>('modes')
  const [cap, setCap] = useState<number | undefined>(undefined)
  const wrapRef = useRef<HTMLDivElement>(null)

  const close = (): void => {
    setOpen(false)
    setView('modes')
  }
  const pick = (go: () => void) => (): void => {
    close()
    go()
  }
  const pickBranch = (b: string): void => {
    log('scope.branch', { sid: sessionId, base: b })
    pick(() => onScope({ kind: 'branch', base: b }))()
  }
  const toCommits = (): void => {
    log('scope.history', { sid: sessionId })
    const panel = wrapRef.current?.closest('.dock-head')?.clientWidth
    setCap(panel ? panel - 16 : undefined)
    setView('commits')
    usage.count('gitHistory.opened')
    history?.list()
  }
  useDismiss(open, wrapRef, close)

  const shown = history?.state?.shown
  const answer = answerOf(scope, base, !!turnOn, !!shown)
  const wide = view === 'commits'
  return (
    <div className={`scope${open ? ' open' : ''}`} ref={wrapRef}>
      <button
        type="button"
        className="pick sm scope-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        data-tip={tip ? t('review.scope.tipWith', { tip }) : t('review.scope.tip')}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <span className={`pick-v sc-label${scope.kind === 'branch' && scope.branch && answer === 'branch' ? ' sc-split' : ''}`}>
          {chipLabel(answer, scope, shown?.hash, t)}
        </span>
        <ChevronDown className="chev" />
      </button>
      {open && (
        <div className={`scope-pop${wide ? ' wide' : ''}`} style={wide ? { maxWidth: cap } : undefined} role="menu" aria-label={t('review.scope.tip')}>
          {view === 'modes' ? (
            <ModesView
              answer={answer}
              base={base}
              turn={turn}
              history={!!history}
              onWorking={pick(() => onScope({ kind: 'working' }))}
              onTurn={onTurnScope && pick(onTurnScope)}
              onBase={pickBranch}
              onBranches={() => setView('branches')}
              onCommits={toCommits}
            />
          ) : (
            <div className={view === 'commits' ? 'sp-commits' : 'sp-branches'}>
              <BackRow onBack={() => setView('modes')} />
              {view === 'commits' && history ? (
                <CommitsView history={history} onPick={(c) => {
                  usage.count('gitHistory.commitOpened')
                  pick(() => history.show(c))()
                }} />
              ) : (
                <BranchesView sessionId={sessionId} scope={scope} onPick={pickBranch} />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
