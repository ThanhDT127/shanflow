// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SmartRunStepStatus, SmartRunView } from '@shared/protocol'
import { fmtDuration, readyAddress } from './runMeta'
import { getT } from '../../i18n'

export { asksFirst, fmtDuration, fmtElapsed, runDisabledReason, runVerb, settledEnd, stopRunTip } from './runMeta'

export interface StateWord {
  text: string
  tone: 'live' | 'quiet' | 'bad'
  address?: { host: string; url: string }
}

export function stateWord(run: SmartRunView): StateWord | null {
  const t = getT()
  if (run.status === 'analyzing') return { text: t('composer.run.state.analyzing'), tone: 'live' }
  if (run.status === 'running') return liveWord(run)
  const last = run.lastResult
  if (!last) return null
  if (run.status === 'stopped') return { text: t('composer.run.state.stopped'), tone: 'quiet' }
  const exit = last.exitCode ?? '?'
  if (run.type === 'service') return { text: t('composer.run.state.crashed', { exit: String(exit) }), tone: 'bad' }
  if (run.status === 'failed') return { text: t('composer.run.state.failed', { exit: String(exit), took: fmtDuration(last.durationMs) }), tone: 'bad' }
  return { text: t('composer.run.state.passed', { took: fmtDuration(last.durationMs) }), tone: 'quiet' }
}

function liveWord(run: SmartRunView): StateWord {
  const t = getT()
  if (run.awaitingInput) return { text: t('composer.run.state.waiting'), tone: 'live' }
  const address = readyAddress(run)
  if (address) return { text: t('composer.run.state.ready'), tone: 'live', address }
  if (run.service?.state === 'starting') return { text: t('composer.run.state.starting'), tone: 'live' }
  const step = run.stepStates.indexOf('executing')
  const text =
    run.type === 'task' && run.steps.length > 1 && step >= 0
      ? t('composer.run.state.runningStep', { step: step + 1, total: run.steps.length })
      : t('composer.run.state.running')
  return { text, tone: 'live' }
}

export function effectiveStepStates(run: SmartRunView): SmartRunStepStatus[] {
  return run.stepStates.length === run.steps.length
    ? run.stepStates
    : run.steps.map(() => 'await')
}

export function runFolder(run: SmartRunView, projectPath: string | undefined): string | null {
  const cwd = run.cwd ?? run.lastResult?.cwd
  if (!cwd || !projectPath || cwd === projectPath) return null
  return cwd.split(/[\\/]/).filter(Boolean).pop() ?? cwd
}


export function steerPlaceholder(run: SmartRunView): string {
  const t = getT()
  if (run.status === 'analyzing') return t('composer.run.steer.analyzing')
  if (run.awaitingInput) return t('composer.run.steer.awaiting')
  if (run.status === 'running') return t('composer.run.steer.running')
  if (!run.steps.length) return t('composer.run.steer.noSteps')
  if (run.status === 'failed') return t('composer.run.steer.failed')
  if (run.status === 'idle') return t('composer.run.steer.idle')
  return t('composer.run.steer.other')
}
