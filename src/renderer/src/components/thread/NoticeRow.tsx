// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { AgentEngine, AuthReason, FailureKind } from '@shared/protocol'
import type { MessageKey } from '@shared/i18n'
import { ANTHROPIC_KEY_OVERRIDDEN, ANTHROPIC_UNREACHABLE } from '@shared/sign-in-title'
import { useStore, type ThreadItem, type ThreadNotice } from '../../store'
import { signInCardKind } from '../../store/sign-in-state'
import { OVERLOAD_TITLE } from '../engines/engine-copy'
import { Warn, ChevronRight } from '../icons'
import { useThreadEngine, useThreadSession } from './thread-engine'
import { PlanLimitNotice } from './PlanLimitNotice'
import { BillingCard, SignInCard } from './SignInCard'
import { EngineFailureCard, ModelSwitchCard } from './FailureCards'
import { getT, useT } from '../../i18n'

function ContextNotice({ title, detail }: { title: string; detail?: string | undefined }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="ctx-notice">
      <button className="ctx-head" onClick={() => setOpen((o) => !o)}>
        <Warn />
        <span>{title}</span>
        {detail && <ChevronRight className={`ctx-chev${open ? ' open' : ''}`} />}
      </button>
      {open && detail && <div className="ctx-body">{detail}</div>}
    </div>
  )
}

function InterruptNotice() {
  const t = useT()
  const sessionId = useThreadSession()
  const [arriving] = useState(() => !!useStore.getState().freshStop[sessionId])
  useEffect(() => {
    if (!arriving) return
    useStore.setState((s) => {
      const { [sessionId]: _, ...freshStop } = s.freshStop
      return { freshStop }
    })
  }, [arriving, sessionId])
  return (
    <div className={`turn-outcome${arriving ? ' arriving' : ''}`}>
      <svg className="halt" viewBox="0 0 10 10" aria-hidden="true">
        <rect x=".5" y=".5" width="9" height="9" rx="1.2" />
      </svg>
      <span className="to-word">{t('thread.notice.stopped')}</span>
    </div>
  )
}

interface NoticeHead {
  title: string
  detail?: string
}

const ERROR_TITLE_MAX = 120

export function splitErrorLine(message: string): NoticeHead {
  const body = message.replace(/^API Error:\s*/, '').trim()
  if (body.length <= ERROR_TITLE_MAX) return { title: body }
  const end = body.search(/[.!?](?:\s|$)/)
  const head = end > 0 ? body.slice(0, end + 1) : body
  return { title: head.length > ERROR_TITLE_MAX ? head.slice(0, ERROR_TITLE_MAX) : head, detail: body }
}

const OWN_LINE: Partial<Record<string, MessageKey>> = {
  [ANTHROPIC_UNREACHABLE]: 'thread.notice.anthropicUnreachable',
  [ANTHROPIC_KEY_OVERRIDDEN]: 'thread.notice.anthropicKeyOverridden'
}

function ownWords(message: string): string {
  const key = OWN_LINE[message]
  return key ? getT()(key) : message
}

function failureHead(failure: FailureKind, message: string, engine: AgentEngine): NoticeHead {
  switch (failure) {
    case 'overload':
      return { title: OVERLOAD_TITLE[engine], detail: message }
    case 'context':
      return engine === 'claude'
        ? { title: getT()('thread.compact.windowFull') }
        : { title: getT()('thread.compact.windowFull'), detail: message }
    case 'auth':
    case 'billing':
    case 'refusal':
    case 'model':
    case 'engine':
    case 'other':
      return splitErrorLine(ownWords(message))
  }
}

function AuthNotice({ id, message, engine, reason }: { reason: AuthReason | undefined; id: string; message: string; engine: AgentEngine }) {
  const kind = useStore((s) => signInCardKind(engine, reason, s))
  return kind ? <SignInCard id={id} kind={kind} message={message} /> : <ContextNotice {...splitErrorLine(message)} />
}

export function NoticeRow({ id, notice }: { id: string; notice: ThreadNotice }) {
  const t = useT()
  const engine = useThreadEngine()
  switch (notice.kind) {
    case 'stopped':
      return <InterruptNotice />
    case 'failed': {
      if (notice.failure === 'auth') return <AuthNotice id={id} reason={notice.authReason} message={notice.message} engine={engine} />
      if (notice.failure === 'billing') return <BillingCard id={id} message={notice.message} />
      if (notice.failure === 'refusal' || notice.failure === 'model')
        return <ModelSwitchCard id={id} failure={notice.failure} message={notice.message} />
      if (notice.failure === 'engine') return <EngineFailureCard id={id} message={notice.message} />
      const row = <ContextNotice {...failureHead(notice.failure, notice.message, engine)} />
      return notice.planLimit ? (
        <PlanLimitNotice id={id} continuedAt={notice.autoContinuedAt}>
          {row}
        </PlanLimitNotice>
      ) : (
        row
      )
    }
    case 'send-failed':
      return <ContextNotice {...splitErrorLine(notice.message)} />
    case 'compact-failed':
      return <ContextNotice title={t('thread.notice.compactFailed')} detail={notice.error} />
    case 'compact-skipped':
      return <ContextNotice title={t('thread.notice.compactSkipped')} detail={t('thread.notice.skipDetail')} />
  }
}

export const isCompaction = (it: ThreadItem): boolean => it.role === 'assistant' && it.compact !== undefined

export const isNoticeItem = (it: ThreadItem): boolean => it.role === 'notice' || isCompaction(it)
