// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { claudeKeySaved, claudeLoggedIn } from '../../store/sign-in-state'
import { claudePlanLabel } from '../settings/EngineStatus'
import { KeyRemoval } from './KeyRemoval'
import { CloseButton, SheetFrame } from './SheetFrame'
import { textRecord } from '../../i18n/lazy'
import { Button } from '../controls'

type SignOutEngine = 'claude' | 'codex'

const NAME: Record<SignOutEngine, string> = { claude: 'Claude', codex: 'Codex' }

const SHARED: Record<SignOutEngine, string> = textRecord({
  claude: 'settings.signOut.shared.claude',
  codex: 'settings.signOut.shared.codex'
})

export function SignOutSheet() {
  const target = useStore((s) => s.signIn)
  if (!target || target.engine === 'antigravity' || !target.signOut) return null
  return target.engine === 'claude' ? <ClaudeSignOut switching={!!target.switching} /> : <SignOut engine="codex" switching={!!target.switching} />
}

function ClaudeSignOut({ switching }: { switching: boolean }) {
  const [onKey] = useState(() => claudeKeySaved(useStore.getState()))
  return onKey ? <KeySignOut /> : <SignOut engine="claude" switching={switching} />
}

function KeySignOut() {
  const close = useStore((s) => s.closeSignIn)
  const dropKey = useStore((s) => s.dropClaudeKey)
  const next = useStore((s) => (claudeLoggedIn(s) ? claudePlanLabel(s.account.claude) : undefined))
  const t = useT()
  return (
    <SheetFrame title={t('settings.signOut.title', { engine: NAME.claude })} onClose={close}>
      <div className="si-body">
        <KeyRemoval next={next} />
      </div>
      <div className="sheet-actions">
        <Button variant="primary" onClick={() => void dropKey()}>
          {t('settings.signOut.button')}
        </Button>
        <CloseButton label={t('common.cancel')} onClick={close} />
      </div>
    </SheetFrame>
  )
}

function SignOut({ engine, switching }: { engine: SignOutEngine; switching: boolean }) {
  const close = useStore((s) => s.closeSignIn)
  const signOut = useStore((s) => s.signOut)
  const openSignIn = useStore((s) => s.openSignIn)
  const [step, setStep] = useState<'before' | 'working' | 'still'>('before')
  const working = step === 'working'
  const t = useT()
  const go = (): void => {
    setStep('working')
    void signOut(engine).then((out) => {
      if (!out) setStep('still')
      else if (switching) openSignIn('sidebar', { engine })
      else close()
    })
  }
  const started = useRef(false)
  useEffect(() => {
    if (!switching || started.current) return
    started.current = true
    go()
  }, [switching])
  return (
    <SheetFrame title={t('settings.signOut.title', { engine: NAME[engine] })} onClose={working ? () => {} : close}>
      <div className="si-body">
        <p>{SHARED[engine]}</p>
        {working && (
          <p className="si-wait" role="status">
            <span className="si-spin" aria-hidden="true" />
            {t('settings.signOut.working')}
          </p>
        )}
        {step === 'still' && <p className="si-fail">{t('settings.signOut.still')}</p>}
      </div>
      <div className="sheet-actions">
        <Button variant="primary" disabled={working} onClick={go}>
          {step === 'still' ? t('settings.tryAgain') : t('settings.signOut.button')}
        </Button>
        <CloseButton label={t('common.cancel')} disabled={working} onClick={close} />
      </div>
    </SheetFrame>
  )
}
