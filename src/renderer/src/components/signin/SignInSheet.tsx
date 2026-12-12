// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { lazy, Suspense, useState } from 'react'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { useCopyFeedback } from '../lib/clipboard'
import { isMacPlatform } from '../lib/keyboard'
import { BrowserLink, useTerminalLink } from './BrowserLink'
import { Cmd } from './Cmd'
import { CloseButton, SheetFrame } from './SheetFrame'
import { useConsoleSignIn, type ConsoleFailure, type ConsoleSignIn } from './useConsoleSignIn'
import { usePlanTerminal, type PlanTerminal } from './usePlanTerminal'
import { textRecord } from '../../i18n/lazy'
import { Button } from '../controls'

const INSTALL_GUIDE = 'https://code.claude.com/docs/en/setup'
const installCmd = (): string => (isMacPlatform() ? 'curl -fsSL https://claude.ai/install.sh | bash' : 'irm https://claude.ai/install.ps1 | iex')

type Way = 'plan' | 'console'

const SheetTermViewport = lazy(() => import('../dock/terminal/TermViewport').then((m) => ({ default: m.SheetTermViewport })))
const TermGridProbe = lazy(() => import('../dock/terminal/TermViewport').then((m) => ({ default: m.TermGridProbe })))

export function SignInSheet() {
  const open = useStore((s) => s.signIn?.engine === 'claude' && !s.signIn.signOut)
  return open ? <Sheet /> : null
}

function Sheet() {
  const [way, setWay] = useState<Way>('plan')
  const flow = useConsoleSignIn()
  const plan = usePlanTerminal()
  const installed = useStore((s) => s.claudeCodeInstalled)
  const inTerminal = way === 'plan' && plan.step.at !== 'before'
  const running = plan.step.at === 'starting' || plan.step.at === 'installing' || plan.step.at === 'signing-in'
  const waiting = way === 'console' && flow.step.at !== 'before'
  const t = useT()
  return (
    <SheetFrame title={t(installed ? 'settings.signIn.claude.title' : 'settings.signIn.claude.setUpTitle')} wide={inTerminal} onClose={running ? () => {} : flow.cancel}>
      <div className="si-body">
        {!waiting && !inTerminal && <WaySeg way={way} setWay={setWay} />}
        {way === 'plan' ? <PlanBody plan={plan} /> : <ConsoleBody flow={flow} />}
      </div>
      {way === 'plan' ? <PlanActions plan={plan} close={flow.cancel} /> : <ConsoleActions flow={flow} />}
    </SheetFrame>
  )
}

function WaySeg({ way, setWay }: { way: Way; setWay: (w: Way) => void }) {
  const t = useT()
  const tab = (w: Way, label: string) => (
    <button type="button" role="tab" aria-selected={way === w} className={way === w ? 'on' : ''} onClick={() => setWay(w)}>
      {label}
    </button>
  )
  return (
    <div className="seg" role="tablist" aria-label={t('settings.signIn.claude.with')}>
      {tab('plan', t('settings.signIn.claude.plan'))}
      {tab('console', 'API')}
    </div>
  )
}

function OtherWays() {
  const t = useT()
  return (
    <a href={INSTALL_GUIDE} target="_blank" rel="noreferrer" data-tip={t('settings.signIn.claude.otherWaysTip')}>
      {t('settings.signIn.claude.otherWays')}
    </a>
  )
}

function PlanBody({ plan }: { plan: PlanTerminal }) {
  const { step } = plan
  const installed = useStore((s) => s.claudeCodeInstalled)
  const link = useTerminalLink(step.at === 'signing-in' ? step.terminalId : null)
  const t = useT()
  if (step.at === 'before') return <PlanLead open={plan.manual} toggle={plan.toggleManual} />
  const ended = step.at === 'ended' || step.at === 'install-failed'
  const installing = step.at === 'installing' || (step.at === 'starting' && !installed)
  return (
    <>
      {step.at === 'ended' && <p className="si-fail">{t('settings.signIn.stillSignedOut')}</p>}
      {step.at === 'install-failed' && (
        <p className="si-fail">
          {t('settings.signIn.claude.installFailed')} <OtherWays />
        </p>
      )}
      {!ended && (
        <p className="si-wait" role="status">
          <span className="si-spin" aria-hidden="true" />
          {installing ? t('settings.signIn.claude.installing') : t('settings.signIn.finishBelow')}
        </p>
      )}
      {link && <BrowserLink link={link} />}
      <div className={`si-term${ended ? ' ended' : ''}`}>
        <Suspense fallback={null}>
          {'terminalId' in step ? <SheetTermViewport terminalId={step.terminalId} grid={step.grid} /> : <TermGridProbe onGrid={plan.run} />}
        </Suspense>
      </div>
    </>
  )
}

function PlanLead({ open, toggle }: { open: boolean; toggle: () => void }) {
  const installed = useStore((s) => s.claudeCodeInstalled)
  const t = useT()
  return (
    <>
      <p>{t('settings.signIn.claude.lead')}</p>
      <button type="button" className="si-link si-more" aria-expanded={open} onClick={toggle}>
        {open ? t('settings.signIn.hideSteps') : t('settings.signIn.manualSteps')}
      </button>
      {open && (
        <ol className="si-steps">
          {!installed && (
            <li className="si-step-cmd">
              <span>{t('settings.signIn.claude.stepInstall')}</span>
              <Cmd text={installCmd()} />
            </li>
          )}
          <li>
            <span>{t('settings.signIn.claude.stepRun')}</span>
            <Cmd text="claude" />
          </li>
          <li>
            <span>{t('settings.signIn.claude.stepSignIn')}</span>
          </li>
        </ol>
      )}
    </>
  )
}

function PlanActions({ plan, close }: { plan: PlanTerminal; close: () => void }) {
  const { step } = plan
  const installed = useStore((s) => s.claudeCodeInstalled)
  const t = useT()
  if (step.at === 'starting' || step.at === 'installing' || step.at === 'signing-in') {
    return (
      <div className="sheet-actions">
        <Button onClick={plan.cancel}>{t('common.cancel')}</Button>
      </div>
    )
  }
  const [label, tip] =
    step.at === 'before'
      ? installed
        ? [t('settings.signIn.signIn'), t('settings.signIn.claude.signInTip')]
        : [t('settings.signIn.claude.startSetup'), t('settings.signIn.claude.startSetupTip')]
      : [step.at === 'ended' ? t('settings.signIn.startAgain') : t('settings.tryAgain'), undefined]
  return (
    <div className="sheet-actions">
      <Button variant="primary" data-tip={tip} onClick={plan.start}>
        {label}
      </Button>
      <CloseButton label={t('common.close')} onClick={close} />
    </div>
  )
}

function ConsoleBody({ flow }: { flow: ConsoleSignIn }) {
  const { step } = flow
  const t = useT()
  if (step.at === 'before') return <p>{t('settings.signIn.claude.consoleLead')}</p>
  if (step.at === 'failed') return <FailureLine failure={step.failure} />
  return (
    <>
      <p className="si-wait" role="status">
        <span className="si-spin" aria-hidden="true" />
        {t('settings.signIn.waitingBrowser')}
      </p>
      {step.link === null ? (
        <p className="si-small">
          <button type="button" className="si-link" onClick={flow.showLink}>
            {t('settings.signIn.browserDidntOpen')}
          </button>
        </p>
      ) : (
        <PasteCode flow={flow} link={step.link} badCode={step.badCode} />
      )}
    </>
  )
}

function PasteCode({ flow, link, badCode }: { flow: ConsoleSignIn; link: string; badCode: boolean }) {
  const { copied, copy } = useCopyFeedback(() => link)
  const t = useT()
  return (
    <form
      className="si-paste"
      id="si-paste"
      onSubmit={(e) => {
        e.preventDefault()
        flow.submitCode(new FormData(e.currentTarget).get('code')?.toString() ?? '')
      }}
    >
      <span>{t('settings.signIn.pasteLead')}</span>
      <span>
        <Button small onClick={copy}>
          {copied ? t('common.copied') : t('settings.signIn.copyLink')}
        </Button>
      </span>
      <input name="code" className={`si-field${badCode ? ' bad' : ''}`} aria-label={t('settings.signIn.code')} spellCheck={false} autoComplete="off" />
      {badCode && <p className="si-err">{t('settings.signIn.badCode')}</p>}
    </form>
  )
}

const FAILURE_LINE: Record<ConsoleFailure['reason'], string> = textRecord({
  other: 'settings.signIn.fail.other',
  network: 'settings.signIn.fail.network',
  exchange: 'settings.signIn.fail.exchange',
  'on-hold': 'settings.signIn.fail.onHold',
  managed: 'settings.signIn.fail.managed'
})

function FailureLine({ failure }: { failure: ConsoleFailure }) {
  const t = useT()
  return (
    <p className="si-fail" data-tip={failure.message}>
      {FAILURE_LINE[failure.reason]}
      {failure.url && (
        <>
          {' '}
          <a href={failure.url} target="_blank" rel="noreferrer">
            {t('settings.signIn.viewDetails')}
          </a>
        </>
      )}
    </p>
  )
}

function ConsoleActions({ flow }: { flow: ConsoleSignIn }) {
  const { step } = flow
  const t = useT()
  return (
    <div className="sheet-actions">
      {step.at === 'before' && (
        <Button variant="primary" onClick={flow.begin}>
          {t('settings.signIn.continueInBrowser')}
        </Button>
      )}
      {step.at === 'failed' && (
        <Button variant="primary" onClick={flow.begin}>
          {t('settings.tryAgain')}
        </Button>
      )}
      {step.at === 'waiting' && step.link !== null && (
        <Button variant="primary" submit form="si-paste">
          {t('settings.signIn.signIn')}
        </Button>
      )}
      <CloseButton label={step.at === 'before' ? t('common.close') : t('common.cancel')} onClick={flow.cancel} />
    </div>
  )
}
