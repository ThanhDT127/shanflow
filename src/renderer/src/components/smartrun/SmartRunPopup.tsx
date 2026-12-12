// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, useState } from 'react'
import type { SmartRunView } from '@shared/protocol'
import { useStore } from '../../store'
import { overlayAbove } from '../../store/surface-ladder'
import { Close } from '../icons'
import { trace } from '../lib/trace'
import { isComposing } from '../lib/keyboard'
import { useModalFocus } from '../lib/overlay/useModalFocus'
import { keyText } from '../lib/chords'
import { ENTER } from '../lib/keyHint'
import { RenameableName } from '../lib/RenameableName'
import { FactDot, Facts } from '../lib/FactDot'
import { SmartRunMark } from './SmartRunsGroup'
import { RunSheet } from './RunSheet'
import { asksFirst, runDisabledReason, runVerb, stateWord, steerPlaceholder, stopRunTip } from './meta'
import { OpenMark } from './SmartRunRowView'
import { NarrativeBlock } from './AgentReply'
import { useT } from '../../i18n'
import { Button } from '../controls'

const log = trace('smartrun')

const SPLIT_KEY = 'smartRunSplit'
type Split = 'side' | 'stack'

const INTERACTIVE = 'button, summary, a, select, input, textarea, [contenteditable], [role=button]'

function enterRunsFrom(dialog: HTMLElement | null, focused: Element | null): boolean {
  if (!dialog || !focused) return false
  return focused === dialog || (dialog.contains(focused) && !focused.closest(INTERACTIVE))
}

export function SmartRunPopup(): React.JSX.Element | null {
  const runId = useStore((s) => s.smartRunPopup)
  const run = useStore((s) =>
    s.smartRunPopup
      ? Object.values(s.smartRuns)
          .flat()
          .find((r) => r.id === s.smartRunPopup)
      : undefined
  )
  if (!runId || !run) return null
  return <PopupBody run={run} />
}

function PopupBody({ run }: { run: SmartRunView }): React.JSX.Element {
  const t = useT()
  const openSmartRun = useStore((s) => s.openSmartRun)
  const openSmartRunConfirm = useStore((s) => s.openSmartRunConfirm)
  const updateSmartRun = useStore((s) => s.updateSmartRun)
  const runSmartRun = useStore((s) => s.runSmartRun)
  const [split, setSplit] = useState<Split>(() =>
    localStorage.getItem(SPLIT_KEY) === 'stack' ? 'stack' : 'side'
  )
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!dialogRef.current!.contains(document.activeElement)) dialogRef.current!.focus()
  }, [run.id])
  useModalFocus(dialogRef)

  const close = (): void => {
    log('popup.close', { runId: run.id })
    openSmartRun(null)
  }

  const fire = (): void => {
    if (asksFirst(run)) openSmartRunConfirm(run.id)
    else runSmartRun(run.id)
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent): void {
      const s = useStore.getState()
      if (e.defaultPrevented || isComposing(e) || overlayAbove(s, 'smartRunPopup')) return
      if (e.key === 'Escape') {
        e.preventDefault()
        log('popup.close', { runId: run.id, via: 'esc' })
        openSmartRun(null)
        return
      }
      if (e.key === 'Enter') {
        if (!enterRunsFrom(dialogRef.current, document.activeElement)) return
        const cur = Object.values(s.smartRuns)
          .flat()
          .find((r) => r.id === run.id)
        if (!cur || cur.status === 'running' || runDisabledReason(cur) != null) return
        e.preventDefault()
        log('popup.run', { runId: run.id, via: 'enter' })
        if (asksFirst(cur)) s.openSmartRunConfirm(run.id)
        else s.runSmartRun(run.id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [run.id, openSmartRun])

  const pickSplit = (next: Split): void => {
    setSplit(next)
    localStorage.setItem(SPLIT_KEY, next)
  }

  const spark = run.awaitingInput
    ? ' stdin'
    : run.status === 'running'
      ? ' live'
      : run.status === 'analyzing'
        ? ' analyzing'
        : ''

  return (
    <div
      className="srun-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div
        ref={dialogRef}
        className={`srun ${split === 'side' ? 'split-side' : 'split-stack'}`}
        role="dialog"
        aria-label={t('composer.run.popup.label')}
        tabIndex={-1}
      >
        <div className="srun-head">
          <SmartRunMark className={`srun-headglyph${spark}`} />
          <RenameableName
            name={run.name}
            editTitle={t('composer.run.rename')}
            onCommit={(name) => updateSmartRun(run.id, { name })}
          />
          <PopupState run={run} />
          <span className="right">
            <PopupVerbs run={run} onFire={fire} />
            <span className="hd-fw" role="separator" aria-orientation="vertical" />
            <div className="seg srun-seg" role="group" aria-label={t('composer.run.popup.split')}>
              <button
                className={split === 'side' ? 'active' : ''}
                aria-label={t('composer.run.popup.side')}
                data-tip={t('composer.run.popup.side')}
                onClick={() => pickSplit('side')}
              >
                ⇄
              </button>
              <button
                className={split === 'stack' ? 'active' : ''}
                aria-label={t('composer.run.popup.stacked')}
                data-tip={t('composer.run.popup.stacked')}
                onClick={() => pickSplit('stack')}
              >
                ⇅
              </button>
            </div>
            <button
              className="x"
              data-tip={t('common.close')}
              aria-label={t('composer.run.popup.close')}
              onClick={close}
            >
              <Close />
            </button>
          </span>
        </div>
        <div className="srun-body">
          <AgentPane key={run.id} run={run} />
          <section className="pane run" aria-label={t('composer.run.popup.output')}>
            <RunSheet run={run} />
          </section>
        </div>
      </div>
    </div>
  )
}

function PopupState({ run }: { run: SmartRunView }): React.JSX.Element | null {
  const openRunAddress = useStore((s) => s.openRunAddress)
  const t = useT()
  const word = stateWord(run)
  if (!word) return null
  if (!word.address)
    return (
      <span className={`sr-state ${word.tone}`}>
        <Facts text={word.text} />
      </span>
    )
  const { host, url } = word.address
  return (
    <span className="sr-state ok">
      {word.text}
      <FactDot />
      <button className="sr-addr" data-tip={t('composer.run.openAddress', { host })} onClick={() => openRunAddress(url)}>
        {host}
      </button>
    </span>
  )
}

function PopupVerbs({ run, onFire }: { run: SmartRunView; onFire: () => void }): React.JSX.Element {
  const stopSmartRun = useStore((s) => s.stopSmartRun)
  const restartSmartRun = useStore((s) => s.restartSmartRun)
  const openRunAddress = useStore((s) => s.openRunAddress)
  const reanalyzeSmartRun = useStore((s) => s.reanalyzeSmartRun)
  const t = useT()
  const reason = runDisabledReason(run)
  const settled = run.status !== 'running' && run.status !== 'analyzing'
  const service = run.status === 'running' ? run.service : undefined
  const verb = runVerb(run)
  return (
    <>
      {settled && run.steps.length > 0 && (
        <Button
          small
          variant="primary"
          keys={ENTER}
          disabled={reason != null}
          tip={reason ?? undefined}
          onClick={onFire}
        >
          {run.type !== 'service' && run.lastResult ? t('composer.run.popup.runAgain') : verb}
        </Button>
      )}
      {settled && (
        <Button small onClick={() => reanalyzeSmartRun(run.id)}>
          {t('composer.run.popup.reanalyze')}
        </Button>
      )}
      {service?.state === 'ready' && (
        <Button small onClick={() => openRunAddress(service.url)}>
          <OpenMark />
          {t('common.open')}
        </Button>
      )}
      {service && service.state !== 'starting' && (
        <Button small data-tip={t('composer.run.popup.restartTip')} onClick={() => restartSmartRun(run.id)}>
          {t('composer.run.restart')}
        </Button>
      )}
      {!settled && (
        <Button
          small
          data-tip={run.status === 'running' ? stopRunTip(run) : undefined}
          onClick={() => stopSmartRun(run.id)}
        >
          {t('common.stop')}
        </Button>
      )}
    </>
  )
}

function AgentPane({ run }: { run: SmartRunView }): React.JSX.Element {
  const blocks = useStore((s) => s.smartRunNarrative[run.id])
  const steerSmartRun = useStore((s) => s.steerSmartRun)
  const answerSmartRun = useStore((s) => s.answerSmartRun)
  const updateSmartRun = useStore((s) => s.updateSmartRun)
  const [draft, setDraft] = useState('')
  const t = useT()
  const bodyRef = useRef<HTMLDivElement>(null)
  const steerRef = useRef<HTMLInputElement>(null)
  const [stick, setStick] = useState(true)

  const list = blocks ?? []
  useEffect(() => {
    const el = bodyRef.current
    if (el && stick) el.scrollTop = el.scrollHeight
  }, [list, stick])

  const send = (): void => {
    const text = draft.trim()
    if (!text) return
    if (run.awaitingInput) answerSmartRun(run.id, text)
    else if (!run.steps.length && run.status !== 'analyzing') updateSmartRun(run.id, { steps: [text] })
    else steerSmartRun(run.id, text)
    setDraft('')
  }

  return (
    <section className="pane agent" aria-label={t('composer.run.popup.analysis')}>
      <div className="pane-head lbl">{t('composer.run.popup.agent')}</div>
      <div
        className="pane-body"
        ref={bodyRef}
        onScroll={(e) => {
          const el = e.currentTarget
          setStick(el.scrollTop + el.clientHeight >= el.scrollHeight - 8)
        }}
      >
        {list.length === 0 &&
          (run.status === 'analyzing' ? (
            <div className="srun-narr dim">
              {t('composer.run.popup.reading')} <span className="sdots">···</span>
            </div>
          ) : (
            <div className="srun-narr dim">
              {t('composer.run.popup.noAnalysis')}
            </div>
          ))}
        {list.map((b, i) => (
          <NarrativeBlock
            key={i}
            block={b}
            run={run}
            onEscape={() => steerRef.current?.focus()}
          />
        ))}
      </div>
      <div className="steer">
        <svg viewBox="0 0 16 16" strokeWidth={1.5}>
          <path d="M3 13c0-5 3.5-8 10-8M10 2l3 3-3 3" />
        </svg>
        <input
          ref={steerRef}
          type="text"
          spellCheck={false}
          value={draft}
          placeholder={steerPlaceholder(run)}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (isComposing(e)) return
            if (e.key === 'Enter') {
              send()
              return
            }
            if (e.key === 'Escape') {
              e.preventDefault()
              e.stopPropagation()
              e.currentTarget.blur()
            }
          }}
        />
        <span className="key">{keyText(ENTER)}</span>
      </div>
    </section>
  )
}
