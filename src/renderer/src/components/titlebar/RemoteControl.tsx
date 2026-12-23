// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef } from 'react'
import type { RemoteSyncReason, RemoteSyncStatus } from '@shared/protocol'
import { capsOf } from '@shared/engines'
import { useStore } from '../../store'
import { sessionEngineOf } from '../../store/context-window'
import { remoteNeedsPlan, remoteStatusOf } from '../../store/remote-status'
import { useCopyFeedback } from '../lib/clipboard'
import { QrMark } from '../lib/QrMark'
import { Check, Copy } from '../icons'
import { CodexPairing } from './CodexPairing'
import type { MessageKey } from '@shared/i18n'
import { useT } from '../../i18n'
import { Switch } from '../controls'

const PhoneGlyph = ({ className }: { className?: string }): React.JSX.Element => (
  <svg
    className={className}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="4" y="1.6" width="8" height="12.8" rx="1.8" />
    <path d="M6.6 12.4h2.8" />
  </svg>
)
const ExtGlyph = (): React.JSX.Element => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5}>
    <path d="M4 12L12 4M12 4H7M12 4V9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const READINGS: Record<RemoteSyncReason, MessageKey> = {
  stopped: 'chrome.remote.ended',
  superseded: 'chrome.remote.superseded',
  'jwt-expired': 'chrome.remote.ended',
  'creds-untrusted': 'chrome.remote.untrusted',
  'creds-stale-login': 'chrome.remote.signInAgain',
  'creds-invalid': 'chrome.remote.ended',
  'not-entitled': 'chrome.remote.notEntitled',
  'no-token': 'chrome.remote.signInAgain',
  network: 'chrome.remote.network',
  'engine-unsupported': 'chrome.remote.engineUnsupported',
  'chatgpt-sign-in': 'chrome.remote.chatgptSignIn',
  'policy-disabled': 'chrome.remote.policyDisabled',
  'codex-unavailable': 'chrome.remote.codexUnavailable',
  'command-refused': 'chrome.remote.commandRefused'
}

const CODEX_READINGS: Partial<Record<RemoteSyncReason, MessageKey>> = {
  network: 'chrome.remote.networkChatgpt',
  stopped: 'chrome.remote.ended'
}

const AGY_READINGS: Partial<Record<RemoteSyncReason, MessageKey>> = {
  'engine-unsupported': 'chrome.remote.agyUnsupported',
  'command-refused': 'chrome.remote.agyRefused',
  stopped: 'chrome.remote.ended'
}

function reading(status: RemoteSyncStatus, agy: boolean): MessageKey {
  const reason = status.reason ?? 'stopped'
  const over = status.scope === 'machine' ? CODEX_READINGS : agy ? AGY_READINGS : {}
  return over[reason] ?? READINGS[reason]
}

function noteKey(status: RemoteSyncStatus, agy: boolean, needsPlan: boolean): MessageKey | null {
  if (needsPlan) return 'chrome.remote.needsPlan'
  if (status.state === 'connecting') return 'chrome.remote.connecting'
  if (status.state === 'reconnecting') return 'chrome.remote.reconnecting'
  if (status.state === 'error') return reading(status, agy)
  if (agy) return status.state === 'off' ? 'chrome.remote.agyDisclosure' : status.url ? 'chrome.remote.agyLink' : 'chrome.remote.agyNoLink'
  if (status.view === 'resumed') return 'chrome.remote.resumed'
  if (status.view === 'fresh') return 'chrome.remote.fresh'
  return null
}

export function RemoteSwitch({ sessionId }: { sessionId: string }): React.JSX.Element {
  const status = useStore((s) => remoteStatusOf(s, sessionId))
  const machine = status.scope === 'machine'
  const engine = useStore((s) => sessionEngineOf(s, sessionId))
  const agy = capsOf(engine).remote === 'session-command'
  const noChatGpt = useStore((s) => {
    const account = s.engineAuth.codex?.account
    return machine && status.state === 'off' && account !== undefined && account !== 'chatgpt'
  })
  const start = useStore((s) => s.startRemoteSync)
  const stop = useStore((s) => s.stopRemoteSync)
  const focus = useStore((s) => s.remoteFocus)
  const focused = useStore((s) => s.remoteFocused)
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!focus) return
    ref.current!.scrollIntoView({ block: 'nearest' })
    ref.current!.focus()
    focused()
  }, [focus, focused])
  const checked = status.state !== 'off' && (machine || status.state !== 'error')
  const on = status.state === 'connected'
  const t = useT()
  const needsPlan = useStore((s) => !checked && remoteNeedsPlan(s, sessionId))
  const line = noteKey(status, agy, needsPlan)
  return (
    <>
      <div className={`dtl-row rc${on ? ' on' : ''}`} data-tip={!machine && engine === 'claude' ? t('chrome.remote.claudeReach') : undefined}>
        <PhoneGlyph className="g" />
        <span className="t">{t('chrome.remote.title')}</span>
        <Via machine={machine} engine={engine} />
        <span className="end">
          <Switch
            ref={ref}
            on={checked}
            ariaLabel={t('chrome.remote.title')}
            tip={on ? t('chrome.remote.connected') : undefined}
            disabled={needsPlan || noChatGpt}
            onChange={() => void (checked ? stop(sessionId) : start(sessionId))}
          />
        </span>
      </div>
      {line && <p className="dtl-note">{t(line)}</p>}
      {on && machine && <CodexPairing status={status} />}
      {on && !machine && status.url && <LinkRow url={status.url} qr={agy} />}
    </>
  )
}

function Via({ machine, engine }: { machine: boolean; engine: string | undefined }): React.JSX.Element | null {
  const t = useT()
  if (machine) return <span className="via">{t('chrome.remote.viaCodex')}</span>
  return engine === 'claude' ? <span className="via">{t('chrome.remote.viaClaude')}</span> : null
}

function LinkRow({ url, qr }: { url: string; qr: boolean }): React.JSX.Element {
  const { copied, copy } = useCopyFeedback(() => url)
  const t = useT()
  return (
    <>
      <div className="dtl-rc-more">
        <span className="dtl-rc-url">
          <span className="u">{url}</span>
          <a href={url} target="_blank" rel="noreferrer" data-tip={t('chrome.remote.openInBrowser')} aria-label={t('chrome.remote.openInBrowser')}>
            <ExtGlyph />
          </a>
          <button type="button" className={copied ? 'flash' : undefined} data-tip={t('chrome.remote.copyLink')} aria-label={t('chrome.remote.copyLink')} onClick={copy}>
            {copied ? <Check /> : <Copy />}
          </button>
        </span>
      </div>
      {qr && (
        <div className="dtl-rc-more dtl-rc-qr">
          <QrMark text={url} />
        </div>
      )}
    </>
  )
}

export function RemoteControl(): React.JSX.Element | null {
  const sid = useStore((s) => s.activeId)
  const connected = useStore((s) => remoteStatusOf(s, s.activeId).state === 'connected')
  const seed = useStore((s) => s.seedRemoteSync)
  const open = useStore((s) => s.openRemoteControl)
  const t = useT()
  useEffect(() => {
    if (sid) void seed(sid)
  }, [sid, seed])
  if (!connected) return null
  return (
    <span className="tb-phone-wrap no-drag">
      <button
        className="tb-phone on"
        aria-label={t('chrome.remote.connectedOpen')}
        data-tip={t('chrome.remote.title')}
        onClick={open}
      >
        <PhoneGlyph />
      </button>
    </span>
  )
}
