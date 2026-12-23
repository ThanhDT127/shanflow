// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef } from 'react'
import { ScopeChip, type ReviewScope } from '../changes/ScopeChip'
import { type DockHeadVM } from './reviewVm'
import { shownDiff } from '../../review/history/historyModel'
import { FactDot } from '../lib/FactDot'
import { useHeadYield } from './headYield'
import { useT, type T } from '../../i18n'

function HeadScope({ rx, sessionId, tip }: { rx: DockHeadVM; sessionId: string; tip: string | undefined }): React.JSX.Element {
  const { worktree, revScope, setRevScope, lastTurn, turnScoped, scopeToLastTurn } = rx
  const vm = rx.history
  const onScope = (sc: ReviewScope): void => {
    vm?.leave()
    setRevScope(sc)
  }
  const onTurn = scopeToLastTurn && ((): void => (vm?.leave(), scopeToLastTurn()))
  return (
    <>
      <ScopeChip
        sessionId={sessionId}
        scope={revScope}
        onScope={onScope}
        base={worktree?.base}
        turn={lastTurn}
        turnOn={turnScoped}
        onTurnScope={onTurn}
        history={vm}
        tip={tip}
      />
      <span className="sc-dot" aria-hidden="true">
        <FactDot />
      </span>
    </>
  )
}

interface Facts {
  files: string
  add: string
  del: string
}

function headFacts(rx: DockHeadVM, t: T): Facts {
  const h = rx.history?.state
  const sum = h?.shown ? shownDiff(h) : rx.activeSummary
  const count = h?.shown ? (sum?.files.length ?? 0) : rx.files.length
  return { files: t('common.fileCount', { count }), add: `+${sum?.additions ?? 0}`, del: `−${sum?.deletions ?? 0}` }
}

function HeadStats({ facts, tip }: { facts: Facts; tip: string | undefined }): React.JSX.Element {
  return (
    <span className="stats">
      <span className="files" data-tip={tip}>
        {facts.files}
      </span>
      <span className="delta">
        <span className="add">{facts.add}</span>
        <span className="del">{facts.del}</span>
      </span>
    </span>
  )
}

export function DockHead({ rx, lead }: { rx: DockHeadVM; lead?: React.ReactNode }): React.JSX.Element {
  const t = useT()
  const { activeId, changes, toggleTm } = rx
  const facts = headFacts(rx, t)
  const factsTip = `${facts.files} · ${facts.add} ${facts.del}`
  const ref = useRef<HTMLDivElement>(null)
  const scopeKey = [JSON.stringify(rx.revScope), rx.turnScoped, rx.history?.state?.shown?.hash].join('|')
  const step = useHeadYield(ref, `${factsTip}|${scopeKey}`)
  return (
    <div className={`dock-head${step ? ` y${step}` : ''}`} ref={ref}>
      {lead}
      {activeId != null && changes?.isGit && <HeadScope rx={rx} sessionId={activeId} tip={step === 2 ? factsTip : undefined} />}
      <HeadStats facts={facts} tip={step === 1 ? factsTip : undefined} />
      <span className="dspacer" />
      <button
        className="dh-act"
        data-tip={t('review.tm.name')}
        aria-label={t('review.tm.name')}
        onClick={toggleTm}
      >
        <TmClock />
      </button>
    </div>
  )
}

export function TmClock(): React.JSX.Element {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d="M8 5v3l2 1.5" />
      <path d="M13.7 8A5.7 5.7 0 1 1 8 2.3c2.3 0 4.2 1.3 5.1 3.2" />
      <path d="M13.5 2.5v3h-3" />
    </svg>
  )
}
