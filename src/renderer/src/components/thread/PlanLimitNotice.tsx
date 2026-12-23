// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactElement } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { ENGINE_NAME, carryTargets } from '@shared/engines'
import { formatClock } from '@shared/schedule-time'
import type { AgentEngine } from '@shared/protocol'
import { useStore, type ThreadItem } from '../../store'
import { ENGINE_MARK } from '../icons'
import { engineAvailable } from '../composer/engine-models'
import { focusComposer } from '../lib/composerRecovery'
import { useThreadEngine, useThreadSession } from './thread-engine'
import { useT } from '../../i18n'

function isLatestTurn(items: ThreadItem[] | undefined, id: string): boolean {
  return items?.findLast((it) => it.role === 'user' || it.id === id)?.id === id
}

function AutoContinueBox() {
  const t = useT()
  const on = useStore((s) => s.autoContinueAtReset)
  const setOn = useStore((s) => s.setAutoContinueAtReset)
  return (
    <label className="limit-auto">
      <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />
      <span className="limit-box" aria-hidden="true">
        <svg viewBox="0 0 10 10">
          <path d="M2 5.2 4.2 7.3 8 2.8" />
        </svg>
      </span>
      {t('thread.notice.autoContinue')}
    </label>
  )
}

function ContinueOn({ others, gap }: { others: AgentEngine[]; gap: boolean }) {
  const t = useT()
  const forkActive = useStore((s) => s.forkActive)
  const forking = useStore((s) => s.forking)
  const go = (e: AgentEngine) => (): void => void forkActive(e).then(() => requestAnimationFrame(focusComposer))
  const button = (e: AgentEngine, label: string): ReactElement => {
    const Mark = ENGINE_MARK[e]
    return (
      <button key={e} type="button" className="go-other" disabled={forking} onClick={go(e)}>
        <Mark className={`eng-mark ${e}`} aria-hidden="true" />
        {label}
      </button>
    )
  }
  return (
    <div className={`go-others${gap ? ' after-box' : ''}`}>
      {others.length === 1 ? (
        button(others[0]!, t('thread.notice.continueOnEngine', { engine: ENGINE_NAME[others[0]!] }))
      ) : (
        <>
          <span className="lead" aria-hidden="true">
            {t('thread.notice.continueOn')}
          </span>
          <div role="group" aria-label={t('thread.notice.continueOn')} className="go-group">
            {others.map((e) => button(e, ENGINE_NAME[e]))}
          </div>
        </>
      )}
    </div>
  )
}

export function PlanLimitNotice({ id, continuedAt, children }: { id: string; continuedAt?: number | undefined; children: ReactElement }) {
  const t = useT()
  const sessionId = useThreadSession()
  const engine = useThreadEngine()
  const others = useStore(useShallow((s) => carryTargets(engine).filter((e) => engineAvailable(s, e))))
  const latest = useStore((s) => isLatestTurn(s.threads[sessionId], id))
  const waits = useStore((s) => s.sessions.some((x) => x.id === sessionId && x.limitResetsAt !== undefined))
  const box = latest && waits
  return (
    <>
      {children}
      {continuedAt !== undefined && (
        <p className="limit-continued">{t('thread.notice.autoContinuedAt', { time: formatClock(continuedAt) })}</p>
      )}
      {box && <AutoContinueBox />}
      {latest && others.length > 0 && <ContinueOn others={others} gap={box} />}
    </>
  )
}
