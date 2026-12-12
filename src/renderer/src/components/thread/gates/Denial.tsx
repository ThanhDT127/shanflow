// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore, type ThreadItem } from '../../../store'
import { returnToComposer } from '../../../store/composer-return'
import { trace } from '../../lib/trace'
import type { MessageKey } from '@shared/i18n'
import { getT, useT } from '../../../i18n'
import { richT } from '../../../i18n/rich'
import { APPROVAL_NOTE } from './approval-copy'
import { useThreadSession } from '../thread-engine'

const log = trace('thread')

type DenialItem = Extract<ThreadItem, { role: 'denial' }>

const REASON_TYPE_GLOSS: Record<string, MessageKey> = {
  subcommandResults: 'thread.denial.reason.commandRule',
  auto_review: 'thread.denial.reason.codexReviewer'
}

export function reasonTypeLabel(reasonType: string): string {
  const known = REASON_TYPE_GLOSS[reasonType]
  if (known) return getT()(known)
  const words = reasonType
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

function reviewWhy(message: string, rationale: string | undefined): string {
  return rationale ? `${message} — ${rationale}` : message
}

function ApproveAnyway({ item }: { item: DenialItem }) {
  const t = useT()
  const sid = useThreadSession()
  const approveDenial = useStore((s) => s.approveDenial)
  if (item.approval) {
    return (
      <span className="ad-why ad-note">
        {t(APPROVAL_NOTE[item.approval])}
      </span>
    )
  }
  const approve = (): void => {
    log('deny-approve-anyway', { toolUseId: item.denial.toolUseId })
    void approveDenial(sid, item.denial.toolUseId)
  }
  return (
    <button type="button" className="ad-ask" data-tip={t('thread.approval.approveAnyway.tip')} onClick={approve}>
      {t('thread.approval.approveAnyway')}
    </button>
  )
}

export function Denial({ item }: { item: DenialItem }) {
  const t = useT()
  const { denial } = item
  const review = denial.reasonType === 'auto_review'
  const why = review ? reviewWhy(denial.message, denial.reason) : denial.reason || denial.message
  const sid = useThreadSession()
  const askInstead = (): void => {
    log('deny-ask-instead', { toolName: denial.toolName })
    const text = `Re-attempt ${denial.toolName} and ask me to approve it this time.`
    returnToComposer(useStore.getState, sid, { text })
  }
  return (
    <div className="auto-deny" role="status">
      <svg
        viewBox="0 0 16 16"
        fill="none"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M8 1.5l5 2v4c0 3-2.2 5.5-5 7-2.8-1.5-5-4-5-7v-4l5-2zM5.5 8h5" />
      </svg>
      <span className="ad-t">
        {richT(t, 'thread.denial.autoDenied', { tool: <b>{denial.toolName}</b> })}
      </span>
      {denial.agentId && <span className="ad-meta perm-subagent">{t('thread.subagent')}</span>}
      {denial.reasonType && <span className="ad-meta deny-type">{reasonTypeLabel(denial.reasonType)}</span>}
      <span className="ad-meta ad-why" data-tip={why}>
        {why}
      </span>
      {review && denial.approvable && <ApproveAnyway item={item} />}
      {!review && (
        <button
          className="ad-ask"
          data-tip={t('thread.denial.askInstead.tip')}
          onClick={askInstead}
        >
          {t('thread.denial.askInstead')}
        </button>
      )}
    </div>
  )
}
