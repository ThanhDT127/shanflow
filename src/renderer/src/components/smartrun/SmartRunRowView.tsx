// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SVGProps } from 'react'
import type { SmartRunView } from '@shared/protocol'
import { RenameableName } from '../lib/RenameableName'
import { Facts } from '../lib/FactDot'
import { RowTrash } from '../lib/RowTrash'
import { useNow } from '../lib/useNow'
import { fmtElapsed, readyAddress, runDisabledReason, runVerb, settledEnd, stopRunTip, unseenTip } from './runMeta'
import { getT, useT } from '../../i18n'
import { WorktreeTag } from '../dock/terminal/WorktreeTag'
import { RowState, type RowMark } from '../dock/terminal/RowState'

export function SmartRunMark(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg viewBox="0 0 16 16" {...props}>
      <path d="M2.5 5 L9 9 L2.5 13 Z" />
      <path d="M11.6 0.6 L12.66 2.94 L15 4 L12.66 5.06 L11.6 7.4 L10.54 5.06 L8.2 4 L10.54 2.94 Z" />
    </svg>
  )
}

export type RunPending = 'starting' | 'stopping' | 'restarting'

export const pendingWord = (p: RunPending): string => getT()(`composer.run.pending.${p}`)

export function OpenMark(): React.JSX.Element {
  return (
    <svg viewBox="0 0 10 10" className="open-mark" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round">
      <path d="M4 2h4v4M8 2L3.5 6.5" />
    </svg>
  )
}

export function SmartRunRowView({
  run,
  pending,
  selected,
  onOpen,
  onRun,
  onStop,
  onOpenAddress,
  onRename,
  onRemove,
  runWaiting,
  worktree
}: {
  run: SmartRunView
  pending: RunPending | undefined
  selected: boolean
  onOpen: () => void
  onRun: () => void
  onStop: () => void
  onOpenAddress: (url: string) => void
  onRename?: ((name: string) => void) | undefined
  onRemove?: (() => void) | undefined
  runWaiting?: string | undefined
  worktree?: string | undefined
}): React.JSX.Element {
  const t = useT()
  const unseen = run.status === 'running' && run.service?.state === 'unseen'
  const after = (
    <>
      {!pending && <RunStatus status={run.status} />}
      <WorktreeTag name={worktree} />
    </>
  )
  return (
    <div
      className={`srun-row${run.status === 'running' ? ' running' : ''}${selected ? ' sel' : ''}`}
      role="button"
      tabIndex={0}
      aria-current={selected || undefined}
      data-tip={unseen && !pending ? unseenTip() : undefined}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onOpen()
      }}
    >
      <span className="srun-lead">
        <RowState mark={runMark(run, pending)} />
        {!pending && run.status !== 'analyzing' && <RunAct run={run} onRun={onRun} onStop={onStop} waiting={runWaiting} />}
      </span>
      {onRename ? (
        <RenameableName name={run.name} editTitle={t('composer.run.rename')} onCommit={onRename} after={after} />
      ) : (
        <span className="nm">
          <span className="pname">{run.name}</span>
          {after}
        </span>
      )}
      <span className="rt">
        <RunEnd run={run} pending={pending} onOpenAddress={onOpenAddress} />
      </span>
      {onRemove && <RowTrash title={t('composer.run.remove')} onRemove={onRemove} />}
    </div>
  )
}

function runMark(run: SmartRunView, pending: RunPending | undefined): RowMark {
  if (pending || run.status === 'analyzing') return 'wait'
  if (run.status === 'running') return 'run'
  if (run.status === 'stopped') return 'stop'
  if (run.status === 'success') return 'ok'
  return run.status === 'failed' ? 'fail' : 'idle'
}

function RunStatus({ status }: { status: SmartRunView['status'] }): React.JSX.Element | null {
  const shape =
    status === 'running' ? (
      <circle cx="8" cy="8" r="4" fill="currentColor" />
    ) : status === 'success' ? (
      <path d="M3.5 8.4l3 3 6-6.8" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    ) : status === 'failed' ? (
      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
    ) : null
  if (!shape) return null
  return (
    <svg className={`run-st rs-${status}`} viewBox="0 0 16 16" aria-hidden="true">
      {shape}
    </svg>
  )
}

function RunAct({
  run,
  onRun,
  onStop,
  waiting
}: {
  run: SmartRunView
  onRun: () => void
  onStop: () => void
  waiting: string | undefined
}): React.JSX.Element {
  const t = useT()
  const up = run.status === 'running'
  const verb = up ? t('common.stop') : runVerb(run)
  const reason = up ? null : (runDisabledReason(run) ?? waiting ?? null)
  const tip = up ? (stopRunTip(run) ?? verb) : (reason ?? (run.type === 'service' ? t('composer.run.startTip') : verb))
  return (
    <button
      className={`run-act${up ? ' stop' : ''}`}
      disabled={reason != null}
      aria-label={verb}
      data-tip={tip}
      onClick={(e) => {
        e.stopPropagation()
        if (up) onStop()
        else onRun()
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <svg viewBox="0 0 10 10" aria-hidden="true">
        {up ? <rect x="1.5" y="1.5" width="7" height="7" rx="1" /> : <path d="M2 1.5l6 3.5-6 3.5z" />}
      </svg>
    </button>
  )
}

function RunEnd({
  run,
  pending,
  onOpenAddress
}: {
  run: SmartRunView
  pending: RunPending | undefined
  onOpenAddress: (url: string) => void
}): React.JSX.Element | null {
  if (pending) return <span className="rt-wait">{pendingWord(pending)}</span>
  if (run.status === 'running') return <LiveEnd run={run} onOpenAddress={onOpenAddress} />
  const end = settledEnd(run)
  return end ? (
    <span className="el" data-tip={end.tip}>
      <Facts text={end.text} />
    </span>
  ) : null
}

export function AddrHost({ host }: { host: string }): React.JSX.Element {
  const local = host.startsWith('localhost') ? 'localhost' : ''
  return (
    <span className="ah">
      {local && <span className="ah-l">{local}</span>}
      {host.slice(local.length)}
    </span>
  )
}

function LiveEnd({ run, onOpenAddress }: { run: SmartRunView; onOpenAddress: (url: string) => void }): React.JSX.Element {
  const t = useT()
  const address = readyAddress(run)
  if (address)
    return (
      <button
        className="el addr"
        data-tip={t('composer.run.openAddress', { host: address.host })}
        onClick={(e) => {
          e.stopPropagation()
          onOpenAddress(address.url)
        }}
      >
        <AddrHost host={address.host} />
        <OpenMark />
      </button>
    )
  if (run.service?.state === 'starting') return <span className="el">{t('composer.run.startingWord')}</span>
  return <TickingElapsed startedAt={run.startedAt ?? Date.now()} />
}

function TickingElapsed({ startedAt }: { startedAt: number }): React.JSX.Element {
  const now = useNow()
  return <span className="el">{fmtElapsed(now - startedAt)}</span>
}
