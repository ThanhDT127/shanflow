// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PermissionDecision, PermissionRequest } from '@shared/protocol'
import { ENGINE_NAME } from '@shared/engines'
import { useStore, type ThreadItem } from '../../../store'
import { useThreadEngine } from '../thread-engine'
import { trace } from '../../lib/trace'
import { useT } from '../../../i18n'
import { keyTip } from './approval-copy'
import {
  APP_WARNING,
  PERMISSIONS,
  PERMISSION_FOR,
  PERMISSION_NAME,
  computerButtons,
  computerTitle,
  enableLine,
  paneTip,
  type ComputerButton
} from './computer-copy'
import { DcHead, DecisionCard } from './DecisionCard'
import { cardChoice, cardKeys } from './card-keys'
import { UnattendedLine } from './UnattendedLine'
import { TEST_IDS } from '../../../testids'
import { Button } from '../../controls'

const api = window.api
const log = trace('thread')

type PermItem = Extract<ThreadItem, { role: 'permission' }>

function WarningLine({ name, text }: { name: string; text: string }) {
  return (
    <div className="dc-note danger cu-warn">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden="true">
        <path d="M8 1.6L1 14h14L8 1.6zM8 6.4v3.1M8 11.6v.1" />
      </svg>
      <span>
        <b>{name}</b> {text}
      </span>
    </div>
  )
}

function PermissionMark({ on }: { on: boolean }) {
  return (
    <svg className="cperm-mark" viewBox="0 0 16 16" aria-hidden="true">
      {on ? <path d="M3.5 8.4l3 3 6-6.6" /> : <circle cx="8" cy="8" r="6" />}
    </svg>
  )
}

function AccessBody({ request }: { request: PermissionRequest }) {
  const t = useT()
  const missing = request.computer?.missing ?? []
  return (
    <div className="cperm-list">
      {PERMISSIONS.map((p) => {
        const on = !missing.includes(p)
        return (
          <div key={p} className={on ? 'cperm-row on' : 'cperm-row'}>
            <PermissionMark on={on} />
            <div>
              <div className="cperm-name">{t(PERMISSION_NAME[p])}</div>
              <div className="cperm-for">{t(PERMISSION_FOR[p])}</div>
              {!on && p === 'screen' && <div className="cperm-then">{t('thread.computer.reopenLine')}</div>}
            </div>
            {on ? (
              <span className="cperm-on">{t('thread.computer.perm.on')}</span>
            ) : (
              <button type="button" className="cperm-open" data-tip={paneTip(p)} onClick={() => void api.openComputerPermission(p)}>
                {t('thread.computer.openSettings')}
                <svg viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M4.5 2.5H9.5V7.5M9.5 2.5L3 9" />
                </svg>
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

function ComputerBody({ request, engine }: { request: PermissionRequest; engine: string }) {
  const t = useT()
  switch (request.approvalKind) {
    case 'computerApps':
      return (
        <>
          {(request.computer?.apps ?? []).map(
            (a) => a.warning && <WarningLine key={a.id} name={a.name} text={t(APP_WARNING[a.warning])} />
          )}
        </>
      )
    case 'computerAccess':
      return <AccessBody request={request} />
    default:
      return <div className="dc-note">{enableLine(engine)}</div>
  }
}

export function ComputerApproval({ item }: { item: PermItem }) {
  const t = useT()
  const answerStore = useStore((s) => s.answer)
  const engine = useThreadEngine()
  const { request } = item
  const answer = (decision: PermissionDecision): void => {
    log('permission-answer', { id: request.id, decision, kind: request.approvalKind })
    void answerStore(request.id, decision)
  }
  const press = (b: ComputerButton): void => {
    if ('reopen' in b) {
      log('computer-reopen', { id: request.id })
      void api.quitAndReopen()
    } else answer(b.decision)
  }
  return (
    <DecisionCard className="perm computer" data-testid={TEST_IDS.computerApprovalCard} aria-label={t('thread.computer.label')} {...cardKeys()}>
      <DcHead kind="shield">{computerTitle(request)}</DcHead>
      <ComputerBody request={request} engine={ENGINE_NAME[engine]} />
      <UnattendedLine requestId={request.id} safe={t('thread.approval.denied')} />
      <div className="dc-acts perm-act">
        {computerButtons(request).map((b, i) => (
          <Button
            key={b.label}
            variant={b.primary ? 'primary' : 'secondary'}
            {...keyTip(i + 1, t(b.tip ?? b.label))}
            {...cardChoice(i + 1, b.safe ? 'safe' : undefined)}
            onClick={() => press(b)}
          >
            {t(b.label)}
          </Button>
        ))}
      </div>
    </DecisionCard>
  )
}
