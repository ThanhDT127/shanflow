// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { memo, useEffect, useRef, useState } from 'react'
import type { SmartRunStepStatus, SmartRunView } from '@shared/protocol'
import { useStore } from '../../store'
import { Edit } from '../icons'
import { useNow } from '../lib/useNow'
import { FactDot, Facts } from '../lib/FactDot'
import { useCopyFeedback } from '../lib/clipboard'
import { IconCopyButton } from '../thread/prose/CopyButton'
import { CommandInput } from './EditableCommand'
import { fmtDuration, fmtElapsed, readyAddress } from './runMeta'
import { useT } from '../../i18n'

const MARK: Record<SmartRunStepStatus, string> = {
  await: '○',
  executing: '',
  complete: '✓',
  failed: '✗',
  skipped: '○',
  stopped: '■'
}

const FLASH_MS = 700

function Caret(): React.JSX.Element {
  return (
    <svg className="rs2-cv" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
      <path d="M3.5 2l3 3-3 3" />
    </svg>
  )
}

export function CopyAll({ steps }: { steps: string[] }): React.JSX.Element {
  const line = steps.join(' && ')
  const { copied, copy } = useCopyFeedback(() => line)
  const t = useT()
  return (
    <button type="button" className={`rs2-copyall${copied ? ' copied' : ''}`} data-tip={t('composer.run.copyAllTip', { line })} onClick={copy}>
      {copied ? t('common.copied') : t('composer.run.copyAll')}
    </button>
  )
}

function StepEnd({ run, index, status }: { run: SmartRunView; index: number; status: SmartRunStepStatus }): React.JSX.Element | null {
  const took = (run.status === 'running' ? run.stepDurations : run.lastResult?.stepDurations)?.[index]
  const dur = took === undefined ? '' : fmtDuration(took)
  const t = useT()
  if (status === 'executing') return <LiveEnd run={run} index={index} />
  if (status === 'complete') return dur ? <span className="rs2-end">{dur}</span> : null
  if (status === 'failed')
    return (
      <span className="rs2-end bad">
        <Facts text={[t('composer.run.step.exit', { exit: String(run.lastResult?.exitCode ?? '?') }), dur].filter(Boolean).join(' · ')} />
      </span>
    )
  if (status === 'skipped') return <span className="rs2-end">{t('composer.run.step.skipped')}</span>
  if (status === 'stopped')
    return (
      <span className="rs2-end">
        <Facts text={[t('composer.run.step.stopped'), dur].filter(Boolean).join(' · ')} />
      </span>
    )
  return null
}

function LiveEnd({ run, index }: { run: SmartRunView; index: number }): React.JSX.Element {
  const now = useNow()
  const t = useT()
  const last = index === run.steps.length - 1
  const address = last ? readyAddress(run) : null
  if (address)
    return (
      <span className="rs2-end live">
        {t('composer.run.state.ready')}
        <FactDot />
        {address.host}
      </span>
    )
  if (last && run.service?.state === 'starting') return <span className="rs2-end live">{t('composer.run.startingWord')}</span>
  return <span className="rs2-end live">{fmtElapsed(now - (run.stepStartedAt ?? run.startedAt ?? now))}</span>
}

function useJumpedTo(runId: string, index: number, open: () => void): { ref: React.RefObject<HTMLDivElement | null>; flash: boolean } {
  const jump = useStore((s) => (s.smartRunJump?.runId === runId && s.smartRunJump.step === index ? s.smartRunJump.seq : 0))
  const ref = useRef<HTMLDivElement>(null)
  const [flash, setFlash] = useState(false)
  useEffect(() => {
    if (!jump) return
    open()
    ref.current?.scrollIntoView({ block: 'nearest' })
    setFlash(true)
    const t = setTimeout(() => setFlash(false), FLASH_MS)
    return () => clearTimeout(t)
  }, [jump])
  return { ref, flash }
}

export const StepRow = memo(function StepRow({
  run,
  cmd,
  index,
  status
}: {
  run: SmartRunView
  cmd: string
  index: number
  status: SmartRunStepStatus
}): React.JSX.Element {
  const output = useStore((s) => s.smartRunOutput[run.id]?.[index])
  const t = useT()
  const [userOpen, setUserOpen] = useState<boolean | null>(null)
  useEffect(() => setUserOpen(null), [status])
  const { ref, flash } = useJumpedTo(run.id, index, () => setUserOpen(true))

  const open = !!output && (userOpen ?? (status === 'executing' || status === 'failed'))
  const blocked = status === 'executing' && run.awaitingInput
  const toggle = (): void => {
    if (output) setUserOpen(!open)
  }
  return (
    <div ref={ref} className={`rs2${open ? ' open' : ''}${status === 'failed' ? ' bad-step' : ''}${flash ? ' flash' : ''}`}>
      <div
        className="rs2-h"
        role="button"
        tabIndex={0}
        aria-expanded={output ? open : undefined}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return
          e.preventDefault()
          toggle()
        }}
      >
        {status === 'executing' ? <span className="rs2-mk live" /> : <span className={`rs2-mk is-${status}`}>{MARK[status]}</span>}
        <span className="rs2-n">{index + 1}</span>
        <StepCommand run={run} cmd={cmd} index={index} />
        <StepEnd run={run} index={index} status={status} />
        {output ? <Caret /> : <span className="rs2-cv" />}
      </div>
      {open && output && <StepOutput text={output} follow={status === 'executing'} />}
      {blocked && (
        <div className="rs-ask">
          ? {run.awaitingInput!.prompt} {t('composer.run.step.blocked')}
          <FactDot />
          {t('composer.run.step.relay')}
        </div>
      )}
    </div>
  )
})

function StepCommand({ run, cmd, index }: { run: SmartRunView; cmd: string; index: number }): React.JSX.Element {
  const updateSmartRun = useStore((s) => s.updateSmartRun)
  const [editing, setEditing] = useState(false)
  const t = useT()
  const commit = (next: string): void => updateSmartRun(run.id, { steps: run.steps.map((s, i) => (i === index ? next : s)) })
  return (
    <>
      {editing ? (
        <CommandInput className="rs2-input" value={cmd} editTitle={t('composer.run.step.edit')} onCommit={commit} onDone={() => setEditing(false)} />
      ) : (
        <code className="rs2-cmd" data-tip={cmd}>
          {cmd}
        </code>
      )}
      <StepTools cmd={cmd} editTip={t('composer.run.step.edit')} onEdit={run.status === 'running' ? undefined : () => setEditing(true)} />
      {run.allowed?.includes(cmd) && (
        <button
          type="button"
          className="rs-allowed"
          data-tip={t('composer.run.step.askAgain')}
          onClick={(e) => {
            e.stopPropagation()
            updateSmartRun(run.id, { allowed: run.allowed!.filter((s) => s !== cmd) })
          }}
        >
          {t('composer.run.step.wontAsk')}
        </button>
      )}
    </>
  )
}

export function StopRow({ run }: { run: SmartRunView }): React.JSX.Element {
  const stopOutput = useStore((s) => s.smartRunStopOutput[run.id])
  const updateSmartRun = useStore((s) => s.updateSmartRun)
  const [editing, setEditing] = useState(false)
  const t = useT()
  return (
    <div className={`rs2 stop${stopOutput ? ' open' : ''}`}>
      <div className="rs2-h">
        <span className="rs2-mk is-stopped">■</span>
        <span className="rs2-n" />
        {editing ? (
          <CommandInput
            className="rs2-input"
            value={run.stop}
            editTitle={t('composer.run.step.editStop')}
            onCommit={(stop) => updateSmartRun(run.id, { stop })}
            onDone={() => setEditing(false)}
          />
        ) : (
          <code className="rs2-cmd" data-tip={run.stop}>
            {run.stop}
          </code>
        )}
        <StepTools cmd={run.stop} editTip={t('composer.run.step.editStop')} onEdit={() => setEditing(true)} />
      </div>
      {stopOutput && <StepOutput text={stopOutput} follow={false} />}
    </div>
  )
}

function StepTools({ cmd, editTip, onEdit }: { cmd: string; editTip: string; onEdit: (() => void) | undefined }): React.JSX.Element {
  const t = useT()
  return (
    <span className="rs2-tools" onClick={(e) => e.stopPropagation()}>
      <IconCopyButton className="rs2-tool" label={t('composer.run.step.copy')} tip={t('composer.run.step.copy')} getText={() => cmd} />
      {onEdit && (
        <button type="button" className="rs2-tool" aria-label={editTip} data-tip={editTip} onClick={onEdit}>
          <Edit sw={1.6} />
        </button>
      )}
    </span>
  )
}

function StepOutput({ text, follow }: { text: string; follow: boolean }): React.JSX.Element {
  const [el, setEl] = useState<HTMLPreElement | null>(null)
  const [stick, setStick] = useState(true)

  useEffect(() => {
    if (el && follow && stick) el.scrollTop = el.scrollHeight
  }, [el, text, follow, stick])

  return (
    <pre
      ref={setEl}
      className="rs2-out"
      onScroll={() => {
        if (el) setStick(el.scrollTop + el.clientHeight >= el.scrollHeight - 8)
      }}
    >
      {text}
    </pre>
  )
}
