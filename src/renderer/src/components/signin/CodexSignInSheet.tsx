// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { EngineAuth } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { useCopyFeedback } from '../lib/clipboard'
import { CODEX_LOGIN_CMD, checkKindFor, loginCmd } from '../engines/engine-copy'
import { CodexSetUp, needsSetUp } from './CodexSetUp'
import { CloseButton, SheetFrame } from './SheetFrame'
import { useCloseOnReady } from './useCloseOnReady'
import { useCodexSignIn, type CodexSignIn } from './useCodexSignIn'
import { richT } from '../../i18n/rich'
import { Button } from '../controls'

const DEVICE_PAGE = 'auth.openai.com/codex/device'

type Tab = 'chatgpt' | 'apiKey'

const keySignedIn = (auth: EngineAuth | undefined): boolean =>
  auth?.account === 'apiKey' && (auth.state === 'ready' || auth.state === 'rejected')

export function CodexSignInSheet() {
  const target = useStore((s) => s.signIn)
  return target?.engine === 'codex' && !target.signOut ? <Sheet tab={target.tab ?? 'chatgpt'} /> : null
}

function Sheet({ tab }: { tab: Tab }) {
  const auth = useStore((s) => s.engineAuth.codex)
  const close = useStore((s) => s.closeSignIn)
  useCloseOnReady(auth?.state === 'ready', close)
  return auth && needsSetUp(auth) ? <CodexSetUp auth={auth} /> : <SignIn initial={tab} auth={auth} />
}

function SignIn({ initial, auth }: { initial: Tab; auth: EngineAuth | undefined }) {
  const [tab, setTab] = useState<Tab>(initial)
  const flow = useCodexSignIn()
  const t = useT()
  return (
    <SheetFrame title={t('settings.signIn.codex.title')} onClose={flow.cancel}>
      <div className="si-body">
        {flow.step.at === 'before' && <TabSeg tab={tab} setTab={setTab} />}
        <SignInBody flow={flow} tab={tab} auth={auth} />
      </div>
      {flow.step.at === 'unavailable' ? <CheckAgain close={flow.cancel} /> : <SignInActions flow={flow} tab={tab} />}
    </SheetFrame>
  )
}

function TabSeg({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  const t = useT()
  const button = (t: Tab, label: string) => (
    <button type="button" role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
      {label}
    </button>
  )
  return (
    <div className="seg" role="tablist" aria-label={t('settings.signIn.claude.with')}>
      {button('chatgpt', 'ChatGPT')}
      {button('apiKey', t('settings.account.apiKey'))}
    </div>
  )
}

function SignInBody({ flow, tab, auth }: { flow: CodexSignIn; tab: Tab; auth: EngineAuth | undefined }) {
  const { step } = flow
  const t = useT()
  switch (step.at) {
    case 'browser':
      return (
        <>
          <Waiting line={t('settings.signIn.waitingBrowser')} />
          <p className="si-small">
            <button type="button" className="si-link" onClick={() => flow.begin('device')}>
              {t('settings.signIn.browserDidntOpen')}
            </button>
          </p>
        </>
      )
    case 'loading':
      return <Waiting line={t('settings.signIn.codex.gettingCode')} />
    case 'code':
      return (
        <>
          <Waiting line={t('settings.signIn.codex.waitingCode')} />
          <DeviceCode url={step.url} code={step.code} />
        </>
      )
    case 'unavailable':
      return <RunInTerminal cmd={auth ? loginCmd(auth).cmd : CODEX_LOGIN_CMD} />
    case 'failed':
      return (
        <p className="si-fail" data-tip={step.message}>
          {t('settings.signIn.fail.other')}
        </p>
      )
    default:
      return tab === 'chatgpt' ? <p>{t('settings.signIn.codex.chatgptLead')}</p> : <KeyForm flow={flow} keySignedIn={keySignedIn(auth)} />
  }
}

function Waiting({ line }: { line: string }) {
  return (
    <p className="si-wait" role="status">
      <span className="si-spin" aria-hidden="true" />
      {line}
    </p>
  )
}

function DeviceCode({ url, code }: { url: string; code: string }) {
  const { copied, copy } = useCopyFeedback(() => code)
  const t = useT()
  return (
    <div className="si-paste">
      <span>{richT(t, 'settings.signIn.codex.deviceLead', { page: <b>{DEVICE_PAGE}</b> })}</span>
      <div className="si-code">
        <b>{code}</b>
        <Button small onClick={copy}>
          {copied ? t('common.copied') : t('common.copy')}
        </Button>
        <Button
          small
          data-tip={t('settings.signIn.codex.openPageTip', { page: DEVICE_PAGE })}
          onClick={() => window.open(url, '_blank')}
        >
          {t('settings.signIn.codex.openPage')}
        </Button>
      </div>
    </div>
  )
}

function KeyForm({ flow, keySignedIn }: { flow: CodexSignIn; keySignedIn: boolean }) {
  const t = useT()
  return (
    <>
      <p>{t('settings.signIn.codex.keyLead')}</p>
      {keySignedIn && <p className="si-small">{t('settings.signIn.codex.keyReplaces')}</p>}
      <form
        id="si-key"
        onSubmit={(e) => {
          e.preventDefault()
          const key = new FormData(e.currentTarget).get('key')?.toString().trim() ?? ''
          e.currentTarget.reset()
          if (key) flow.submitKey(key)
        }}
      >
        <input name="key" type="password" className="si-field" placeholder="sk-…" aria-label={t('settings.signIn.codex.keyAria')} spellCheck={false} autoComplete="off" />
      </form>
    </>
  )
}

function RunInTerminal({ cmd }: { cmd: string }) {
  const { copied, copy } = useCopyFeedback(() => cmd)
  const t = useT()
  return (
    <>
      <p>{t('settings.signIn.codex.runInTerminal')}</p>
      <span className="si-cmd">
        {cmd}
        <button type="button" onClick={copy}>
          {copied ? t('common.copied') : t('common.copy')}
        </button>
      </span>
    </>
  )
}

function SignInActions({ flow, tab }: { flow: CodexSignIn; tab: Tab }) {
  const { step } = flow
  const idle = step.at === 'before' || step.at === 'sending'
  const t = useT()
  return (
    <div className="sheet-actions">
      {idle && tab === 'chatgpt' && (
        <Button variant="primary" onClick={() => flow.begin('chatgpt')}>
          {t('settings.signIn.continueInBrowser')}
        </Button>
      )}
      {idle && tab === 'apiKey' && (
        <Button variant="primary" submit form="si-key" disabled={step.at === 'sending'}>
          {t('settings.signIn.signIn')}
        </Button>
      )}
      {step.at === 'failed' && (
        <Button variant="primary" onClick={flow.retry}>
          {t('settings.tryAgain')}
        </Button>
      )}
      <CloseButton label={step.at === 'before' ? t('common.close') : t('common.cancel')} onClick={flow.cancel} />
    </div>
  )
}

function CheckAgain({ close }: { close: () => void }) {
  const check = useStore((s) => s.checkEngineAgain)
  const [still, setStill] = useState(false)
  const t = useT()
  const recheck = (): void => {
    setStill(false)
    void check(checkKindFor(useStore.getState().engineAuth.codex?.state, 'codex'), 'codex').then(() => setStill(useStore.getState().engineAuth.codex?.state !== 'ready'))
  }
  return (
    <div className="sheet-actions">
      {still && (
        <span className="si-still" role="status">
          {t('settings.signIn.stillSignedOut')}
        </span>
      )}
      <Button variant="primary" onClick={recheck}>
        {t('settings.signIn.checkAgain')}
      </Button>
      <CloseButton label={t('common.close')} onClick={close} />
    </div>
  )
}
