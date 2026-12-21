// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { EngineAuth } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { AGY_INSTALL_URL } from '../engines/engine-copy'
import { agyOutdated, engineReason, engineStateWord } from '../engines/engine-words'
import { payLong } from '../engines/pay-line'
import { useCheckAgain } from '../newsession/EngineNotice'
import { CheckAgain, Row } from './CodexRows'
import { Button } from '../controls'

function UpdateAgy() {
  const checking = useStore((s) => !!s.engineChecking.antigravity)
  const update = useCheckAgain('antigravity')
  const t = useT()
  return (
    <Button small disabled={checking} onClick={update}>
      {t(checking ? 'chrome.engine.agy.updating' : 'chrome.engine.agy.update')}
    </Button>
  )
}

export function AgyStatusRow({ auth }: { auth: EngineAuth }) {
  const t = useT()
  return (
    <Row
      label={t('settings.codex.status')}
      teach={engineReason(auth)}
      lines={[engineStateWord('antigravity', auth.state)]}
      ctl={agyOutdated(auth) ? <UpdateAgy /> : <CheckAgain engine="antigravity" />}
    />
  )
}

export function SignInRow({ auth }: { auth: EngineAuth }) {
  const openSignIn = useStore((s) => s.openSignIn)
  const signedIn = auth.state === 'ready'
  const t = useT()
  return (
    <Row
      label={t('settings.agy.google.label')}
      teach={t('settings.agy.google.teach')}
      lines={[signedIn ? payLong(auth) : undefined]}
      ctl={
        signedIn ? (
          <>
            <span className="prov-state">{t('settings.agy.google.signedIn')}</span>
            <Button small onClick={() => openSignIn('settings', { engine: 'antigravity', signOut: true })}>
              {t('settings.account.signOut')}
            </Button>
          </>
        ) : (
          auth.state === 'signed-out' && (
            <Button small onClick={() => openSignIn('settings', { engine: 'antigravity' })}>
              {t('settings.account.signIn')}
            </Button>
          )
        )
      }
    />
  )
}

function SetUpControls() {
  const openSignIn = useStore((s) => s.openSignIn)
  const t = useT()
  return (
    <>
      <a className="lnk" href={AGY_INSTALL_URL} target="_blank" rel="noreferrer">
        {t('settings.agy.installGuide')}
      </a>
      <Button small onClick={() => openSignIn('settings', { engine: 'antigravity' })}>
        {t('settings.account.setUp')}
      </Button>
    </>
  )
}

export function AgyCliRow({ auth }: { auth: EngineAuth }) {
  const { binary } = auth
  const t = useT()
  if (!binary) {
    return auth.state === 'missing' ? <Row label="Antigravity CLI" teach={t('settings.agy.cli.teachMissing')} ctl={<SetUpControls />} /> : null
  }
  return (
    <Row
      label="Antigravity CLI"
      teach={t('settings.agy.cli.teach', { path: binary.path })}
      ctl={<span className="prov-state">{t('settings.agy.cli.installed', { version: binary.version })}</span>}
    />
  )
}
