// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState, type FormEvent } from 'react'
import type { PushFixRequest, PushHostKey } from '@shared/protocol'
import { isMacPlatform } from '../../lib/keyboard'
import { InlineConfirm } from '../../lib/overlay/InlineConfirm'
import { useT } from '../../../i18n'
import { Button } from '../../controls'

export type Submit<K extends PushFixRequest['fix']> = (req: Extract<PushFixRequest, { fix: K }>) => void

export interface StepProps {
  busy: boolean
  onCancel: () => void
}

export function Actions({
  busy,
  label,
  busyLabel,
  onCancel
}: StepProps & { label: string; busyLabel?: string }): React.JSX.Element {
  const t = useT()
  return (
    <div className="pushf-actions">
      <Button variant="primary" submit disabled={busy}>
        {busy ? (busyLabel ?? t('review.push.pushing')) : label}
      </Button>
      <Button onClick={onCancel}>{t('common.cancel')}</Button>
    </div>
  )
}

const SECRET_FIELD = { type: 'password', autoComplete: 'off', spellCheck: false } as const

export function TokenForm({ host, busy, onSubmit, onCancel }: StepProps & { host: string; onSubmit: Submit<'paste-token'> }): React.JSX.Element {
  const t = useT()
  const [username, setUsername] = useState('')
  const [token, setToken] = useState('')
  const [remember, setRemember] = useState(false)
  const submit = (e: FormEvent): void => {
    e.preventDefault()
    if (!username || !token) return
    setToken('')
    onSubmit({ fix: 'paste-token', username, token, remember })
  }
  return (
    <InlineConfirm className="pushf-step" label={t('review.fix.pasteToken')} onCancel={onCancel}>
      <form className="pushf-form" onSubmit={submit}>
        <div className="pushf-q">{t('review.token.title', { host })}</div>
        <label className="pushf-field">
          <span>{t('review.token.username')}</span>
          <input autoFocus autoComplete="off" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} />
        </label>
        <label className="pushf-field">
          <span>{t('review.token.token')}</span>
          <input {...SECRET_FIELD} value={token} onChange={(e) => setToken(e.target.value)} />
        </label>
        <label className="pushf-check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          {t('review.token.remember', { device: isMacPlatform() ? 'mac' : 'other' })}
        </label>
        <Actions busy={busy} label={t('review.push.button')} onCancel={onCancel} />
      </form>
    </InlineConfirm>
  )
}

export function PassphraseForm({
  keyPath,
  busy,
  onSubmit,
  onCancel
}: StepProps & { keyPath: string; onSubmit: Submit<'enter-passphrase'> }): React.JSX.Element {
  const t = useT()
  const [passphrase, setPassphrase] = useState('')
  const submit = (e: FormEvent): void => {
    e.preventDefault()
    if (!passphrase) return
    setPassphrase('')
    onSubmit({ fix: 'enter-passphrase', passphrase })
  }
  return (
    <InlineConfirm className="pushf-step" label={t('review.fix.enterPassphrase')} onCancel={onCancel}>
      <form className="pushf-form" onSubmit={submit}>
        <label className="pushf-field">
          <span>{t('review.passphrase.for', { path: keyPath })}</span>
          <input {...SECRET_FIELD} autoFocus value={passphrase} onChange={(e) => setPassphrase(e.target.value)} />
        </label>
        <Actions busy={busy} label={t('review.push.button')} onCancel={onCancel} />
      </form>
    </InlineConfirm>
  )
}

export function TrustHost({
  hostKey,
  busy,
  onSubmit,
  onCancel
}: StepProps & { hostKey: PushHostKey; onSubmit: Submit<'trust-host'> }): React.JSX.Element {
  const t = useT()
  const submit = (e: FormEvent): void => {
    e.preventDefault()
    onSubmit({ fix: 'trust-host', fingerprint: hostKey.fingerprint })
  }
  return (
    <InlineConfirm className="pushf-step" label={t('review.trust.label')} onCancel={onCancel}>
      <form className="pushf-form" onSubmit={submit}>
        <code className="pushf-key">
          {hostKey.host} · {hostKey.type} · {hostKey.fingerprint}
        </code>
        {hostKey.published && <div className="pushf-published">{t('review.trust.published')}</div>}
        <Actions busy={busy} label={t('review.fix.trustHost')} onCancel={onCancel} />
      </form>
    </InlineConfirm>
  )
}
