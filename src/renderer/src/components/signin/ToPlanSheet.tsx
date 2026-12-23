// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { claudeLoggedIn } from '../../store/sign-in-state'
import { Button } from '../controls'
import { ENGINE_MARK } from '../icons/engine'
import { claudePlanLabel } from '../settings/EngineStatus'
import { KeyRemoval } from './KeyRemoval'
import { PlanActions, PlanBody } from './PlanSignIn'
import { CloseButton, SheetFrame } from './SheetFrame'
import { usePlanTerminal } from './usePlanTerminal'

export function ToPlanSheet() {
  const close = useStore((s) => s.closeSignIn)
  const check = useStore((s) => s.checkClaudeSignIn)
  const dropKey = useStore((s) => s.dropClaudeKey)
  const loggedIn = useStore(claudeLoggedIn)
  const plan = usePlanTerminal(true)
  const [signingIn, setSigningIn] = useState(false)
  const [checking, setChecking] = useState(false)
  const stuck = useStore((s) => s.keyStuck)
  const t = useT()
  useEffect(() => void check(), [check])

  const accept = async (): Promise<void> => {
    setChecking(true)
    const works = await check()
    setSigningIn(!works)
    if (works) await dropKey()
    setChecking(false)
  }

  const found = loggedIn && (stuck || (plan.step.at === 'before' && !signingIn))
  const before = found || plan.step.at === 'before'
  return (
    <SheetFrame title={t('settings.key.toPlan')} wide={!before} onClose={plan.running || checking ? () => {} : close}>
      <div className="si-body">
        {found ? <FoundLogin /> : <PlanBody plan={plan} />}
        {before && <KeyRemoval />}
      </div>
      {found ? (
        <div className="sheet-actions">
          {!stuck && <PlanLink open={() => setSigningIn(true)} />}
          <Button variant="primary" disabled={checking} onClick={() => void accept()}>
            {t('settings.key.useAccount')}
          </Button>
          <CloseButton label={t('common.cancel')} disabled={checking} onClick={close} />
        </div>
      ) : (
        <PlanActions plan={plan} closeLabel={t('common.cancel')} close={close} />
      )}
    </SheetFrame>
  )
}

function FoundLogin() {
  const claude = useStore((s) => s.account.claude)
  const Mark = ENGINE_MARK.claude
  return (
    <div className="si-found">
      <Mark aria-hidden="true" />
      <span>{claude?.email}</span>
      <span>{claudePlanLabel(claude)}</span>
    </div>
  )
}

function PlanLink({ open }: { open: () => void }) {
  const onConsole = useStore((s) => s.account.claude?.auth === 'api-key')
  const t = useT()
  return onConsole ? (
    <button type="button" className="si-link" onClick={open}>
      {t('settings.key.withPlan')}
    </button>
  ) : null
}
