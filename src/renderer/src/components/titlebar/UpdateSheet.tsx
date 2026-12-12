// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import type { UpdateSheetView, UpdateState } from '@shared/protocol'
import { useStore } from '../../store'
import { CloseButton, SheetFrame } from '../signin/SheetFrame'
import { useT } from '../../i18n'
import { Button } from '../controls'

export const changelogUrl = (version: string): string => `https://shanflow.dev/changelog/#v${version.replaceAll('.', '-')}`

export function UpdateSheet() {
  const view = useStore((s) => (s.view === 'firstrun' ? null : s.updateSheet))
  const state = useStore((s) => s.updateState)
  const running = useStore((s) => s.updateRunning)
  const close = useStore((s) => s.closeUpdateSheet)
  const t = useT()
  if (!view) return null
  if (view === 'check-failed')
    return (
      <Form title={t('chrome.update.checkFailed.title')} text={t('chrome.update.checkFailed.text')} close={close}>
        <CloseButton label={t('chrome.update.ok')} onClick={close} />
      </Form>
    )
  if (view === 'latest' || !state)
    return (
      <Form title={t('chrome.update.latest.title')} text={t('chrome.update.latest.text', { version: running })} close={close}>
        <CloseButton label={t('chrome.update.ok')} onClick={close} />
      </Form>
    )
  return <StateForm state={state} close={close} />
}

function StateForm({ state, close }: { state: UpdateState; close: () => void }) {
  const start = useStore((s) => s.startUpdate)
  const skip = useStore((s) => s.skipUpdate)
  const restart = useStore((s) => s.restartToUpdate)
  const t = useT()
  const notes = (
    <p>
      <a className="si-link" href={changelogUrl(state.version)} target="_blank" rel="noreferrer">
        {t('chrome.update.whatsNew')}
      </a>
    </p>
  )
  switch (state.kind) {
    case 'available':
      return state.selfUpdates ? (
        <Form title={t('chrome.update.available', { version: state.version })} text={t('chrome.update.youHave', { version: state.running })} extra={notes} close={skip}>
          <CloseButton label={t('chrome.update.skip')} onClick={skip} />
          <Button variant="primary" autoFocus onClick={start}>
            {t('chrome.update.update')}
          </Button>
        </Form>
      ) : (
        <Form title={t('chrome.update.available', { version: state.version })} text={t('chrome.update.youHave', { version: state.running })} extra={notes} close={close}>
          <CloseButton label={t('chrome.update.later')} onClick={close} />
          <a className="btn primary" href={state.url} target="_blank" rel="noreferrer" autoFocus onClick={close}>
            {t('chrome.update.openDownload')}
          </a>
        </Form>
      )
    case 'downloading':
      return (
        <Form title={t('chrome.update.downloading', { version: state.version })} extra={<Progress percent={state.percent} />} close={close}>
          <CloseButton label={t('chrome.update.background')} onClick={close} />
        </Form>
      )
    case 'ready':
      return (
        <Form title={t('chrome.update.ready', { version: state.version })} close={close}>
          <CloseButton label={t('chrome.update.later')} onClick={close} />
          <Button variant="primary" autoFocus onClick={restart}>
            {t('chrome.update.restart')}
          </Button>
        </Form>
      )
    case 'failed':
      return (
        <Form
          title={t('chrome.update.failed', { version: state.version })}
          extra={
            <p>
              <a className="si-link" href={state.url} target="_blank" rel="noreferrer">
                {t('chrome.update.downloadPage')}
              </a>
            </p>
          }
          close={close}
        >
          <CloseButton label={t('common.close')} onClick={close} />
          <Button variant="primary" autoFocus onClick={start}>
            {t('chrome.update.tryAgain')}
          </Button>
        </Form>
      )
  }
}

function Progress({ percent }: { percent: number | undefined }) {
  const t = useT()
  const known = percent !== undefined
  return (
    <div className="upd-row">
      <div className={known ? 'upd-bar' : 'upd-bar busy'} role="progressbar" aria-label={t('chrome.update.progress')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
        <span style={known ? { width: `${percent}%` } : undefined} />
      </div>
      {known && <span className="upd-pct">{percent}%</span>}
    </div>
  )
}

function Form({ title, text, extra, close, children }: { title: string; text?: string; extra?: ReactNode; close: () => void; children: ReactNode }) {
  return (
    <SheetFrame title={title} onClose={close}>
      {(text || extra) && (
        <div className="si-body">
          {text && <p>{text}</p>}
          {extra}
        </div>
      )}
      <div className="sheet-actions">{children}</div>
    </SheetFrame>
  )
}
