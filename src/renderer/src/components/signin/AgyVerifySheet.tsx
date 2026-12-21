// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { SheetTermViewport, TermGridProbe } from '../dock/terminal/TermViewport'
import { onTermExit } from '../dock/terminal/termHosts'
import { Cmd } from './Cmd'
import { SheetFrame } from './SheetFrame'
import { useAgyTerminalRun } from './useAgyTerminalRun'
import { Button } from '../controls'

export function AgyVerifySheet() {
  const close = useStore((s) => s.closeSignIn)
  const loadEngineAuth = useStore((s) => s.loadEngineAuth)
  const [term, run] = useAgyTerminalRun('verify')
  const [ended, setEnded] = useState(false)
  const t = useT()
  const terminalId = term && term !== 'manual' ? term.terminalId : null
  useEffect(() => {
    if (terminalId === null) return
    return onTermExit(terminalId, () => {
      setEnded(true)
      void loadEngineAuth('restart', 'antigravity')
    })
  }, [terminalId, loadEngineAuth])

  return (
    <SheetFrame title={t('settings.signIn.agy.verifyTitle')} wide onClose={ended || term === 'manual' ? close : () => {}}>
      <div className="si-body">
        {term === 'manual' ? (
          <p className="si-fail">
            {t('settings.signIn.agy.verifyManual')}
            <Cmd text="agy" />
          </p>
        ) : (
          <p>{t('settings.signIn.agy.verifyLead')}</p>
        )}
        {term !== 'manual' && (
          <div className={`si-term${ended ? ' ended' : ''}`}>
            {term ? <SheetTermViewport terminalId={term.terminalId} grid={term.grid} /> : <TermGridProbe onGrid={run} />}
          </div>
        )}
      </div>
      <div className="sheet-actions">
        <Button onClick={close}>{t('common.close')}</Button>
      </div>
    </SheetFrame>
  )
}
