// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect } from 'react'
import { SHANFLOW_REPO_URL } from '@shared/protocol'
import { useStore } from '../../store'
import { sessionStatus } from '../../store/session-status'
import { Button } from '../controls'
import { useT } from '../../i18n'

export const starGlyph = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
  </svg>
)

export const openRepo = (): void => void window.open(SHANFLOW_REPO_URL, '_blank')

export function StarAsk({ sessionId }: { sessionId: string }) {
  const due = useStore((s) => s.starAsk === sessionId && sessionStatus(s, sessionId) === 'idle')
  return due && <StarCard />
}

function StarCard() {
  const t = useT()
  const step = useStore((s) => s.starAskStep)
  useEffect(() => step('shown'), [])
  return (
    <div className="compose-banner star-ask" role="status">
      {starGlyph}
      <span className="cb-text">{t('chrome.starAsk.text')}</span>
      <Button small onClick={() => step('not-now')}>
        {t('chrome.starAsk.notNow')}
      </Button>
      <Button
        small
        variant="primary"
        onClick={() => {
          openRepo()
          step('star')
        }}
      >
        {t('chrome.starAsk.star')}
      </Button>
    </div>
  )
}
