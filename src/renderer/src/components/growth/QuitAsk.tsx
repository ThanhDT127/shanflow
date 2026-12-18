// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'
import { ASK_TEXT_MAX, QUIT_CHOICES, type QuitChoice } from '@shared/protocol'
import { useStore } from '../../store'
import { useConfirmKeys } from '../lib/overlay/useConfirmKeys'
import { Button, Radio } from '../controls'
import { useT } from '../../i18n'

const CHOICE_KEY = {
  sign_in: 'chrome.quitAsk.signIn',
  not_sure: 'chrome.quitAsk.unsure',
  missing: 'chrome.quitAsk.missing',
  just_trying: 'chrome.quitAsk.trying',
  other: 'chrome.quitAsk.other'
} as const satisfies Record<QuitChoice, string>

export function QuitAsk() {
  const open = useStore((s) => s.quitAsk)
  return open && <QuitAskSheet />
}

function QuitAskSheet() {
  const t = useT()
  const answer = useStore((s) => s.answerQuitAsk)
  const ref = useRef<HTMLDivElement>(null)
  const [choice, setChoice] = useState<QuitChoice | null>(null)
  const [text, setText] = useState('')
  useConfirmKeys(ref, true)
  return (
    <div className="exit-scrim">
      <div ref={ref} className="sheet quit-ask" role="dialog" aria-modal="true" aria-labelledby="quit-ask-head">
        <div className="sheet-head">
          <b id="quit-ask-head">{t('chrome.quitAsk.head')}</b>
        </div>
        <div className="sheet-body qa-reasons" role="radiogroup" aria-labelledby="quit-ask-head">
          {QUIT_CHOICES.map((c) => (
            <Radio key={c} name="quit-choice" checked={choice === c} onChange={() => setChoice(c)}>
              {t(CHOICE_KEY[c])}
            </Radio>
          ))}
          <textarea
            className="field qa-text"
            rows={3}
            maxLength={ASK_TEXT_MAX}
            value={text}
            placeholder={t('chrome.quitAsk.more')}
            aria-label={t('chrome.quitAsk.more')}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
        <div className="sheet-actions">
          <Button disabled={!choice} onClick={() => answer({ choice: choice!, text })}>
            {t('chrome.quitAsk.send')}
          </Button>
          <Button variant="primary" autoFocus onClick={() => answer(null)}>
            {t('chrome.quitAsk.skip')}
          </Button>
        </div>
      </div>
    </div>
  )
}
