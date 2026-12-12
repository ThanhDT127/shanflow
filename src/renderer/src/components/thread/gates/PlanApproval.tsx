// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { PermissionRequest, PlanRecord } from '@shared/protocol'
import { useStore, type ThreadItem } from '../../../store'
import { MarkdownText } from '../MarkdownText'
import { planCount } from '../../plan/PlanRows'
import { keyTip } from './approval-copy'
import { FactDot } from '../../lib/FactDot'
import { cardChoice, cardKeys } from './card-keys'
import { DcHead, DcIcon, DecisionCard } from './DecisionCard'
import { UnattendedLine } from './UnattendedLine'
import { useThreadSession } from '../thread-engine'
import { useT } from '../../../i18n'
import { TEST_IDS } from '../../../testids'
import { Button } from '../../controls'

type PlanRecordItem = Extract<ThreadItem, { role: 'planRecord' }>

export function PlanFork({ request }: { request: PermissionRequest }) {
  const t = useT()
  const sid = useThreadSession()
  const answerPlanDecision = useStore((s) => s.answerPlanDecision)
  return (
    <DecisionCard className="plan-card" data-testid={TEST_IDS.planApprovalCard} aria-label={t('thread.plan.approveTitle')} {...cardKeys()}>
      <DcHead kind="plan">{t('thread.plan.approveTitle')}</DcHead>
      <div className="dc-doc plan-doc">
        <MarkdownText text={request.detail} />
      </div>
      <UnattendedLine requestId={request.id} safe={t('thread.plan.notApproved')} />
      <div className="dc-acts">
        <Button
          variant="primary"
          {...keyTip(1, t('thread.plan.approveAcceptEdits'))}
          {...cardChoice(1, 'lasting')}
          onClick={() => answerPlanDecision(sid, request.id, { kind: 'approve', mode: 'acceptEdits' })}
        >
          {t('thread.plan.approveAcceptEdits')}
        </Button>
        <Button
          {...keyTip(2, t('thread.plan.approveAsk'))}
          {...cardChoice(2)}
          onClick={() => answerPlanDecision(sid, request.id, { kind: 'approve', mode: 'default' })}
        >
          {t('thread.plan.approveAsk')}
        </Button>
        <Button
          {...keyTip(3, t('thread.plan.keepPlanning'))}
          {...cardChoice(3, 'safe')}
          onClick={() => answerPlanDecision(sid, request.id, { kind: 'keep-planning' })}
        >
          {t('thread.plan.keepPlanning')}
        </Button>
      </div>
    </DecisionCard>
  )
}

function AutoPlanCard({ record }: { record: PlanRecord }) {
  const t = useT()
  return (
    <DecisionCard className="plan-card resolved" aria-label={t('thread.plan.autoLabel')}>
      <DcHead
        kind="plan"
        after={
          <span className="aside plan-posture" data-tip={t('thread.plan.modeTip')}>
            {t('thread.plan.under', { mode: record.mode })}
          </span>
        }
      >
        {t('thread.plan.approvedAuto')}
      </DcHead>
      <div className="dc-doc plan-doc">
        <MarkdownText text={record.plan} />
      </div>
    </DecisionCard>
  )
}

function ApprovedPlanRecord({ record }: { record: PlanRecord }) {
  const t = useT()
  const sid = useThreadSession()
  const steps = useStore((s) => s.plans[sid])
  const [open, setOpen] = useState(false)
  const count = steps && steps.length ? planCount(steps) : undefined
  return (
    <div className="records">
      <div className={`plan-reveal${open ? ' open' : ''}`}>
        <button className="perm-note approved pr-summary" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <DcIcon kind="plan" />
          <span className="pn-t">
            {t('thread.plan.approved')}
            <FactDot />
            <b>{t(record.mode === 'acceptEdits' ? 'thread.plan.postureAccept' : 'thread.plan.postureAsk')}</b>
          </span>
          <span className="pr-view">
            {t('thread.plan.view')}
            <svg
              className="pr-caret"
              viewBox="0 0 10 10"
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2 4l3 3 3-3" />
            </svg>
          </span>
        </button>
        {open && (
          <div className="dc-doc plan-doc pr-doc">
            <MarkdownText text={record.plan} />
          </div>
        )}
      </div>
      {count && (
        <div className="perm-note handoff">
          <svg
            viewBox="0 0 16 16"
            fill="none"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 3.5h7M6 8h7M6 12.5h7" />
            <path d="M2.6 3.4l.8.8 1.4-1.6M2.6 7.9l.8.8 1.4-1.6" />
          </svg>
          <span className="pn-t">
            {t('thread.plan.working')}
            <FactDot />
            <span className="live">
              {t('thread.plan.liveList')}
              <FactDot />
              {t('thread.plan.doneOf', { done: count.done, total: count.total })}
            </span>
          </span>
        </div>
      )}
    </div>
  )
}

export function PlanDecision({ item }: { item: PlanRecordItem }) {
  return item.record.resolution === 'auto' ? (
    <AutoPlanCard record={item.record} />
  ) : (
    <ApprovedPlanRecord record={item.record} />
  )
}
