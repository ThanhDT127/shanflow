// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { memo, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type {
  HookNote,
  InfoNote,
  MemoryNote,
  ModeNote,
  ModelFallbackNote,
  NotificationNote,
  PermissionMode,
  PluginNote
} from '@shared/protocol'
import { useStore, type ThreadItem } from '../../store'
import { lastUserPrompt, returnToComposer } from '../../store/composer-return'
import { Brain, Chat, ChevronRight, Plug, Refresh, Spark, Stop, TerminalGlyph, Warn } from '../icons'
import { trace } from '../lib/trace'
import { Dot, FactGap, Facts } from '../lib/FactDot'
import { useThreadSession } from './thread-engine'
import { DcRecord } from './gates/DecisionCard'
import type { MessageKey } from '@shared/i18n'
import { useT } from '../../i18n'
import { richT } from '../../i18n/rich'

const log = trace('thread')

type NoteItem = Extract<ThreadItem, { role: 'note' }>
type WithId<T> = T & { id: string }

const MEMORY_SCOPE: Record<MemoryNote['entries'][number]['scope'], MessageKey> = {
  personal: 'thread.note.scope.personal',
  team: 'thread.note.scope.team',
  organization: 'thread.note.scope.organization'
}

export const SysNote = memo(function SysNote({ item }: { item: NoteItem }) {
  const note = item.note
  switch (note.kind) {
    case 'memory':
      return <MemoryRow note={note} />
    case 'info':
      return <InfoRow note={note} />
    case 'hook':
      return <HookRow note={note} />
    case 'plugin':
      return <PluginRow note={note} />
    case 'command-output':
      return <CommandOutputRow content={note.content} />
    case 'model-fallback':
      return <ModelFallbackRow note={note} />
    case 'model-refusal':
      return <ModelRefusalRow />
    case 'notification':
      return <NotificationRow note={note} />
    case 'mode':
      return <ModeRow note={note} />
    default: {
      const _exhaustive: never = note
      return _exhaustive
    }
  }
})

function MemoryRow({ note }: { note: WithId<MemoryNote> }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const n = note.entries.length
  const canExpand = note.mode === 'synthesize' ? !!note.synthesized : n > 0
  return (
    <div className="sys-note memory" role="status">
      <button className="sn-head" onClick={() => setOpen((o) => !o)} disabled={!canExpand}>
        <Brain />
        <span className="sn-t">{t('thread.note.recalled')}</span>
        <span className="sn-prose">
          <Dot />
          <FactGap />
          {t('common.fileCount', { count: n })}
        </span>
        {canExpand && <ChevronRight className={`sn-chev${open ? ' open' : ''}`} />}
      </button>
      {open && note.mode === 'synthesize' && note.synthesized && (
        <div className="sn-body">{note.synthesized}</div>
      )}
      {open && note.mode === 'select' && (
        <div className="sn-body">
          {note.entries.map((e, i) => (
            <div className="sn-mem" key={i}>
              <b>{e.path}</b>
              <span className="sn-scope">{t(MEMORY_SCOPE[e.scope])}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const LEVEL_TITLE: Record<InfoNote['level'], MessageKey> = {
  info: 'thread.note.level.info',
  notice: 'thread.note.level.notice',
  suggestion: 'thread.note.level.suggestion',
  warning: 'thread.note.level.warning'
}

function InfoRow({ note }: { note: WithId<InfoNote> }) {
  const t = useT()
  if (note.preventContinuation)
    return (
      <div className="sys-note info blocking" role="alert">
        <Stop />
        <span className="sn-t">{t('thread.note.turnStopped')}</span>
        <span className="sn-prose">{note.text}</span>
        <span className="sn-why">{t('thread.note.sendToContinue')}</span>
      </div>
    )
  const prominent = note.level === 'suggestion' || note.level === 'warning'
  return (
    <ProseRow
      className={`info${prominent ? ' prominent' : ''}`}
      icon={note.level === 'warning' ? <Warn /> : note.level === 'suggestion' ? <Spark /> : <Chat />}
      title={t(LEVEL_TITLE[note.level])}
      text={note.text}
    />
  )
}

function ProseRow({ className, icon, title, text }: { className: string; icon: ReactNode; title: string; text: string }) {
  const prose = useRef<HTMLSpanElement>(null)
  const [clipped, setClipped] = useState(false)
  const [open, setOpen] = useState(false)
  useLayoutEffect(() => {
    if (open) return
    const el = prose.current!
    const measure = (): void => setClipped(el.scrollWidth > el.clientWidth + 1 || text.includes('\n'))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [open, text])
  return (
    <div className={`sys-note ${className}`} role="status">
      <button
        className={`sn-head sn-line${open ? ' open' : ''}`}
        onClick={() => setOpen((o) => !o)}
        disabled={!clipped}
        aria-expanded={clipped ? open : undefined}
      >
        {icon}
        <span className="sn-t">{title}</span>
        <span ref={prose} className={`sn-prose${open ? ' open' : ''}`}>
          {text}
        </span>
        {clipped && <ChevronRight className={`sn-chev${open ? ' open' : ''}`} />}
      </button>
    </div>
  )
}

function hookStatus(note: HookNote): MessageKey {
  if (note.phase !== 'done') return 'thread.note.hook.running'
  return note.outcome === 'blocked' ? 'thread.note.hook.blocked' : note.outcome === 'failed' ? 'thread.note.hook.failed' : 'common.done'
}

function HookRow({ note }: { note: WithId<HookNote> }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const blocked = note.outcome === 'blocked'
  const facts = [note.event, note.command].filter(Boolean).join(' · ')
  return (
    <div className={`sys-note hook${blocked ? ' blocking' : ''}`} role={blocked ? 'alert' : 'status'}>
      <button className="sn-head" onClick={() => setOpen((o) => !o)} disabled={!note.text}>
        {blocked ? <Stop /> : <Plug />}
        <span className="sn-t">{t('thread.note.hook')}</span>
        {facts && (
          <span className="sn-prose">
            <Dot />
            <FactGap />
            <Facts text={facts} />
          </span>
        )}
        <span className="sn-status">{t(hookStatus(note))}</span>
        {note.text && <ChevronRight className={`sn-chev${open ? ' open' : ''}`} />}
      </button>
      {open && note.text && <div className="term sn-term">{note.text}</div>}
    </div>
  )
}

const PLUGIN_TITLE: Record<PluginNote['status'], MessageKey> = {
  started: 'thread.note.plugin.started',
  installed: 'thread.note.plugin.installed',
  completed: 'thread.note.plugin.completed',
  failed: 'thread.note.plugin.failed'
}

function PluginRow({ note }: { note: WithId<PluginNote> }) {
  const t = useT()
  return (
    <div className="sys-note plugin" role="status">
      <Plug />
      <span className="sn-t">{t(PLUGIN_TITLE[note.status])}</span>
      {note.name && <span className="sn-prose">{note.name}</span>}
      {note.status === 'failed' && note.error && (
        <span className="sn-why" data-tip={note.error}>
          {note.error}
        </span>
      )}
    </div>
  )
}

function CommandOutputRow({ content }: { content: string }) {
  const t = useT()
  return (
    <div className="sys-note command" role="status">
      <div className="sn-head static">
        <TerminalGlyph />
        <span className="sn-t">{t('thread.note.commandOutput')}</span>
      </div>
      <div className="term sn-term">{content}</div>
    </div>
  )
}

function ModelFallbackRow({ note }: { note: WithId<ModelFallbackNote> }) {
  const t = useT()
  return (
    <div className="sys-note fallback" role="status">
      <Refresh />
      <span className="sn-t">{t('thread.note.switchedModel')}</span>
      <span className="sn-prose">
        {richT(t, 'thread.note.switchedTo', { model: <b>{note.to || t('thread.note.fallbackModel')}</b> })}
      </span>
    </div>
  )
}

function NotificationRow({ note }: { note: WithId<NotificationNote> }) {
  const t = useT()
  return <ProseRow className="notice" icon={<Chat />} title={t('thread.note.level.notice')} text={note.text} />
}

const MODE_NAME: Record<PermissionMode, MessageKey> = {
  default: 'composer.mode.default.short',
  acceptEdits: 'composer.mode.acceptEdits.short',
  plan: 'composer.mode.plan.short',
  auto: 'composer.mode.auto.short',
  bypass: 'composer.mode.bypass.short'
}

function ModeRow({ note }: { note: ModeNote }) {
  const t = useT()
  if (note.phone) return <DcRecord kind="shield">{richT(t, 'thread.note.modeSetOn', { mode: <b>{t(MODE_NAME[note.mode])}</b> }, { phone: note.phone })}</DcRecord>
  const key = note.refused ? 'thread.note.modeKept' : 'thread.note.modeChanged'
  return <DcRecord kind="shield">{richT(t, key, { mode: <b>{t(MODE_NAME[note.mode])}</b> }, { asked: t(MODE_NAME[note.asked]) })}</DcRecord>
}

function ModelRefusalRow() {
  const t = useT()
  const sid = useThreadSession()
  const retry = (): void => {
    const prompt = lastUserPrompt(useStore.getState().threads[sid] ?? [])
    log('refusal-edit-retry', { hasText: !!prompt })
    if (prompt) returnToComposer(useStore.getState, sid, prompt)
  }
  return (
    <div className="sys-note refusal blocking" role="alert">
      <Stop />
      <span className="sn-t">{t('thread.note.declined')}</span>
      <span className="sn-prose">{t('thread.note.declinedWhy')}</span>
      <button className="sn-act" onClick={retry} data-tip={t('thread.note.retryTip')}>
        {t('thread.note.editRetry')}
      </button>
    </div>
  )
}
