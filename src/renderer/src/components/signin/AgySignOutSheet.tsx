// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { EngineAuth } from '@shared/protocol'
import { AGY_LOGOUT_CMD, AGY_SIGN_OUT_CHECKS_MS } from '@shared/antigravity'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { SheetTermViewport, TermGridProbe } from '../dock/terminal/TermViewport'
import { onTermExit } from '../dock/terminal/termHosts'
import { Cmd } from './Cmd'
import { SheetFrame } from './SheetFrame'
import { useAgyTerminalRun } from './useAgyTerminalRun'
import { Button } from '../controls'

const SIGN_OUT_LATE_MS = 3000 + AGY_SIGN_OUT_CHECKS_MS.reduce((sum, ms) => sum + ms, 0)

export function AgySignOutSheet({ auth, switching }: { auth: EngineAuth; switching: boolean }) {
  const close = useStore((s) => s.closeSignIn)
  const openSignIn = useStore((s) => s.openSignIn)
  const [attempt, setAttempt] = useState(0)
  const out = auth.state === 'signed-out'
  useEffect(() => {
    if (out && switching) openSignIn('sidebar', { engine: 'antigravity' })
    else if (out) close()
  }, [out, switching, close, openSignIn])
  return out ? null : <SignOutRun key={attempt} retry={() => setAttempt(attempt + 1)} />
}

function SignOutRun({ retry }: { retry: () => void }) {
  const close = useStore((s) => s.closeSignIn)
  const loadEngineAuth = useStore((s) => s.loadEngineAuth)
  const [term, run] = useAgyTerminalRun('logout')
  const [late, setLate] = useState(false)
  const [ended, setEnded] = useState(false)
  const manual = term === 'manual'
  const t = useT()

  useEffect(() => {
    const timer = setTimeout(() => setLate(true), SIGN_OUT_LATE_MS)
    return () => clearTimeout(timer)
  }, [])
  const terminalId = term && !manual ? term.terminalId : null
  useEffect(() => {
    if (terminalId === null) return
    return onTermExit(terminalId, () => void loadEngineAuth('restart', 'antigravity').then(() => setEnded(true)))
  }, [terminalId, loadEngineAuth])

  return (
    <SheetFrame title={t('settings.signOut.title', { engine: 'Antigravity' })} wide onClose={ended || manual ? close : () => {}}>
      <div className="si-body">
        <p>{t('settings.signOut.shared.agy')}</p>
        {manual ? (
          <p className="si-fail">
            {t('settings.signOut.agy.manual', { cmd: AGY_LOGOUT_CMD })}
            <Cmd text="agy" />
          </p>
        ) : ended ? (
          <p className="si-fail">{t('settings.signOut.still')}</p>
        ) : (
          <p className="si-wait" role="status">
            <span className="si-spin" aria-hidden="true" />
            {late ? t('settings.signOut.agy.late', { cmd: AGY_LOGOUT_CMD }) : t('settings.signOut.agy.working')}
          </p>
        )}
        {!manual && (
          <div className={`si-term${ended ? ' ended' : ''}`}>
            {term ? <SheetTermViewport terminalId={term.terminalId} grid={term.grid} /> : <TermGridProbe onGrid={run} />}
          </div>
        )}
      </div>
      <SignOutActions ended={ended} manual={manual} late={late} retry={retry} close={close} />
    </SheetFrame>
  )
}

function SignOutActions(p: { ended: boolean; manual: boolean; late: boolean; retry: () => void; close: () => void }) {
  const t = useT()
  const loadEngineAuth = useStore((s) => s.loadEngineAuth)
  const canCheck = p.manual || (p.late && !p.ended)
  return (
    <div className="sheet-actions">
      {p.ended && (
        <Button variant="primary" onClick={p.retry}>
          {t('settings.tryAgain')}
        </Button>
      )}
      {canCheck && (
        <Button variant="primary" onClick={() => void loadEngineAuth('restart', 'antigravity')}>
          {t('settings.signIn.checkAgain')}
        </Button>
      )}
      <Button onClick={p.close}>{p.ended || p.manual ? t('common.close') : t('common.cancel')}</Button>
    </div>
  )
}
