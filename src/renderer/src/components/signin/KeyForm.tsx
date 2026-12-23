// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { useT } from '../../i18n'
import { Button } from '../controls'
import { CloseButton } from './SheetFrame'
import { useKeyCheck, type KeyStep } from './useKeyCheck'

const KEYS_PAGE = 'https://platform.claude.com/settings/keys'

interface Props {
  signIn?: { tabs: ReactNode; useConsole: () => void }
  close: () => void
}

export function KeyForm({ signIn, close }: Props) {
  const { step, save } = useKeyCheck({ counted: !!signIn, close })
  const t = useT()
  if (step === 'unchecked')
    return (
      <>
        <div className="si-body">
          <p role="status">{t('settings.key.unchecked')}</p>
        </div>
        <div className="sheet-actions">
          <CloseButton label={t('common.close')} onClick={close} />
        </div>
      </>
    )
  const checking = step === 'checking'
  return (
    <>
      <div className="si-body">
        {signIn?.tabs}
        <form
          id="si-key"
          className="si-key"
          onSubmit={(e) => {
            e.preventDefault()
            const key = new FormData(e.currentTarget).get('key')?.toString().trim()
            if (key && !checking) save(key)
          }}
        >
          <input
            name="key"
            type="password"
            className={`si-field${step === 'refused' ? ' bad' : ''}`}
            placeholder="sk-ant-…"
            aria-label={t('settings.account.apiKey')}
            aria-invalid={step === 'refused'}
            readOnly={checking}
            spellCheck={false}
            autoComplete="off"
          />
          <div className="si-under">
            <KeyLine step={step} />
            {signIn && (
              <button type="button" className="si-link" data-tip={t('settings.key.consoleTip')} onClick={signIn.useConsole}>
                {t('settings.key.console')}
              </button>
            )}
          </div>
        </form>
      </div>
      <div className="sheet-actions">
        <a className="si-link" href={KEYS_PAGE} target="_blank" rel="noreferrer">
          {t('settings.key.get')}
        </a>
        <Button variant="primary" submit form="si-key" disabled={checking}>
          {t('settings.key.save')}
        </Button>
        <CloseButton label={t(signIn && !checking ? 'common.close' : 'common.cancel')} onClick={close} />
      </div>
    </>
  )
}

function KeyLine({ step }: { step: KeyStep }) {
  const t = useT()
  if (step === 'before') return <span>{t('settings.key.bill')}</span>
  if (step === 'checking')
    return (
      <span className="si-wait" role="status">
        <span className="si-spin" aria-hidden="true" />
        {t('settings.key.checking')}
      </span>
    )
  return (
    <span className="si-err" role="alert">
      {t(step === 'refused' ? 'settings.key.refused' : 'settings.key.failed')}
    </span>
  )
}
