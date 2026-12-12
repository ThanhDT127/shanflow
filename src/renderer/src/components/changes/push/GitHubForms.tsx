// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState, type FormEvent } from 'react'
import { useCopyFeedback } from '../../lib/clipboard'
import { InlineConfirm } from '../../lib/overlay/InlineConfirm'
import { Actions, type StepProps, type Submit } from './CredentialForms'
import { useT } from '../../../i18n'
import { Button } from '../../controls'

export function DeviceCode({ code, onCancel }: { code: string; onCancel: () => void }): React.JSX.Element {
  const t = useT()
  const { copied, copy } = useCopyFeedback(() => code)
  return (
    <InlineConfirm className="pushf-step" label={t('review.fix.githubSignIn')} onCancel={onCancel}>
      <div className="pushf-code-row">
        <code className="pushf-code">{code}</code>
        <button type="button" className="pushf-copy" autoFocus onClick={copy}>
          {copied ? t('common.copied') : t('common.copy')}
        </button>
      </div>
      <div className="pushf-note">{t('review.device.note')}</div>
      <div className="pushf-wait" role="status">
        {t('review.device.waiting')}
      </div>
      <div className="pushf-actions">
        <Button onClick={onCancel}>{t('common.cancel')}</Button>
      </div>
    </InlineConfirm>
  )
}

export function PublishForm({
  defaultName,
  busy,
  onSubmit,
  onCancel
}: StepProps & { defaultName: string; onSubmit: Submit<'publish-github'> }): React.JSX.Element {
  const t = useT()
  const [name, setName] = useState(defaultName)
  const [priv, setPriv] = useState(true)
  const submit = (e: FormEvent): void => {
    e.preventDefault()
    if (name.trim()) onSubmit({ fix: 'publish-github', name: name.trim(), private: priv })
  }
  return (
    <InlineConfirm className="pushf-step" label={t('review.integrate.publish')} onCancel={onCancel}>
      <form className="pushf-form" onSubmit={submit}>
        <label className="pushf-field">
          <span>{t('review.publish.repoName')}</span>
          <input autoFocus autoComplete="off" spellCheck={false} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="pushf-check">
          <input type="checkbox" checked={priv} onChange={(e) => setPriv(e.target.checked)} />
          {t('review.publish.private')}
        </label>
        <Actions busy={busy} label={t('review.publish.button')} busyLabel={t('review.publish.busy')} onCancel={onCancel} />
      </form>
    </InlineConfirm>
  )
}

export function BranchForm({ busy, onSubmit, onCancel }: StepProps & { onSubmit: Submit<'create-branch'> }): React.JSX.Element {
  const t = useT()
  const [name, setName] = useState('')
  const submit = (e: FormEvent): void => {
    e.preventDefault()
    if (name.trim()) onSubmit({ fix: 'create-branch', name: name.trim() })
  }
  return (
    <InlineConfirm className="pushf-step" label={t('review.fix.createBranch')} onCancel={onCancel}>
      <form className="pushf-form" onSubmit={submit}>
        <label className="pushf-field">
          <span>{t('review.branch.name')}</span>
          <input autoFocus autoComplete="off" spellCheck={false} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <Actions busy={busy} label={t('review.branch.createPush')} onCancel={onCancel} />
      </form>
    </InlineConfirm>
  )
}
