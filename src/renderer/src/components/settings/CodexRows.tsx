// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import type { EngineAuth, EngineBinarySource, ExternalEngine } from '@shared/protocol'
import type { MessageKey } from '@shared/i18n'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import {
  BUTTON,
  CODEX_INSTALL_URL,
  CODEX_NOTE,
  canDownload,
  downloadLine,
  newerThanTestedLine,
  reasonFor
} from '../engines/engine-copy'
import { planShort } from '../engines/pay-line'
import { useCheckAgain } from '../newsession/EngineNotice'
import { trace } from '../lib/trace'
import { InfoDot } from './controls'
import { FactDot } from '../lib/FactDot'
import { codexStateWord } from './EngineStatus'
import { Button } from '../controls'

const log = trace('settings')

export interface RowProps {
  label: string
  teach?: string | undefined
  ctl: ReactNode
  lines?: (string | undefined)[]
  lineTip?: string | undefined
}

export function Row({ label, teach, ctl, lines = [], lineTip }: RowProps) {
  return (
    <div className="set-row" data-teach={teach}>
      <div className="info">
        <span className="lbl-row">
          <b>{label}</b>
          {teach && <InfoDot teach={teach} />}
        </span>
        {lines.filter(Boolean).map((line) => (
          <span key={line} className="consq" data-tip={lineTip}>
            {line}
          </span>
        ))}
      </div>
      <div className="ctl">{ctl}</div>
    </div>
  )
}

export function CheckAgain({ engine = 'codex' }: { engine?: ExternalEngine }) {
  const checking = useStore((s) => s.engineChecking)
  const checkAgain = useCheckAgain(engine)
  return (
    <Button small disabled={checking} onClick={checkAgain}>
      {checking ? BUTTON.checking : BUTTON.check}
    </Button>
  )
}

function BinaryLinks({ auth }: { auth: EngineAuth }) {
  const chooseEngineBinary = useStore((s) => s.chooseEngineBinary)
  const clearEngineBinary = useStore((s) => s.clearEngineBinary)
  const choose = (): void => {
    log('write', { scope: 'app', key: 'codexBinaryPath', value: 'dialog' })
    void chooseEngineBinary()
  }
  const automatic = (): void => {
    log('write', { scope: 'app', key: 'codexBinaryPath', value: 'automatic' })
    void clearEngineBinary()
  }
  return (
    <>
      {auth.binary?.source === 'setting' && (
        <button type="button" className="reset-link" onClick={automatic}>
          {BUTTON.automatic}
        </button>
      )}
      <button type="button" className="reset-link" onClick={choose}>
        {BUTTON.choose}
      </button>
    </>
  )
}

export function SignInRow() {
  const openSignIn = useStore((s) => s.openSignIn)
  const t = useT()
  return (
    <Row
      label={t('settings.account.label')}
      teach={t('settings.codex.account.signInTeach')}
      ctl={
        <Button small onClick={() => openSignIn('settings', { engine: 'codex' })}>
          {t('settings.account.signIn')}
        </Button>
      }
    />
  )
}

export function DownloadRow({ auth }: { auth: EngineAuth }) {
  const downloadEngine = useStore((s) => s.downloadEngine)
  const t = useT()
  const { download } = auth
  if (!download || !canDownload(auth)) return null
  const { received, installing, error } = download
  const running = received !== undefined || installing === true
  const start = (): void => {
    log('write', { scope: 'app', key: 'codexDownload', value: download.version })
    void downloadEngine()
  }
  return (
    <Row
      label={t('settings.codex.download.label', { version: download.version })}
      teach={CODEX_NOTE.downloadTeach}
      lines={[downloadLine(download)]}
      lineTip={download.errorDetail}
      ctl={
        <Button small disabled={running} onClick={start}>
          {error && !running ? t('settings.tryAgain') : t('settings.codex.download.button')}
        </Button>
      }
    />
  )
}

export function InstallRows({ auth }: { auth: EngineAuth }) {
  const t = useT()
  return (
    <>
      <DownloadRow auth={auth} />
      <Row
        label={t('settings.codex.install.label')}
        teach={t('settings.codex.install.teach')}
        ctl={
          <a className="lnk" href={CODEX_INSTALL_URL} target="_blank" rel="noreferrer">
            {t('settings.codex.install.how')}
          </a>
        }
      />
      <Row
        label={t('settings.codex.install.already')}
        teach={reasonFor(auth)}
        ctl={
          <>
            <CheckAgain />
            <BinaryLinks auth={auth} />
          </>
        }
      />
    </>
  )
}

export function StatusRow({ auth }: { auth: EngineAuth | undefined }) {
  const t = useT()
  return (
    <Row
      label={t('settings.codex.status')}
      teach={auth && reasonFor(auth)}
      lines={[codexStateWord(auth?.state ?? 'unknown')]}
      ctl={<CheckAgain />}
    />
  )
}

export function AccountRow({ auth }: { auth: EngineAuth }) {
  const openSignIn = useStore((s) => s.openSignIn)
  const t = useT()
  return (
    <Row
      label={t('settings.account.label')}
      teach={t('settings.codex.account.teach')}
      ctl={
        <>
          <span className="prov-state">{auth.email ?? planShort(auth)}</span>
          <Button small onClick={() => openSignIn('settings', { engine: 'codex', signOut: true })}>
            {t('settings.account.signOut')}
          </Button>
        </>
      }
    />
  )
}

const VERSION_TEACH: Partial<Record<EngineBinarySource, MessageKey>> = {
  managed: 'settings.codex.version.managed',
  bundled: 'settings.codex.version.bundled',
  updated: 'settings.codex.version.updated'
}
const VERSION_WORD: Partial<Record<EngineBinarySource, MessageKey>> = {
  'bundled': 'settings.codex.version.wordBundled',
  'updated': 'settings.codex.version.wordUpdated',
  'codex-app': 'settings.codex.version.wordOwn',
  'path': 'settings.codex.version.wordOwn'
}

export function VersionRow({ auth }: { auth: EngineAuth }) {
  const { binary } = auth
  const t = useT()
  return (
    <Row
      label={t('settings.version.label')}
      teach={binary && t(VERSION_TEACH[binary.source] ?? 'settings.codex.version.installed', { path: binary.path })}
      lines={[
        newerThanTestedLine(auth),
        auth.restartPending && CODEX_NOTE.restartPending,
        binary?.source === 'env' ? CODEX_NOTE.envNote : undefined
      ]}
      ctl={
        <>
          <span className="prov-state">
            {t((binary && VERSION_WORD[binary.source]) ?? 'settings.codex.version.word')}
            {binary?.version && (
              <>
                <FactDot />
                {binary.version}
              </>
            )}
          </span>
          <BinaryLinks auth={auth} />
        </>
      }
    />
  )
}
