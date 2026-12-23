// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { RunWhy, ScheduledRun, SessionStatus } from '@shared/protocol'
import { ENGINE_NAME } from '@shared/codex'
import { getT } from '../../i18n'
import { clock, firstLine } from './when-words'

export type RunGlyph = 'run' | 'perm' | 'ask' | 'done' | 'idle' | 'error' | 'halt' | 'x' | 'dash' | 'clock'

export type RunFix = 'sign-in' | 'choose-model'

export interface RunLine {
  glyph: RunGlyph
  text: string
  tone: 'reply' | 'need' | 'fact'
  fix?: RunFix
  title?: string
}

export interface RunLive {
  status?: SessionStatus | undefined
  unseen: boolean
}

interface NotStarted {
  short: string
  text: string
  glyph: RunGlyph
  fix?: RunFix
  title?: string
}

export function notStarted(why: RunWhy | undefined): NotStarted {
  const t = getT()
  switch (why?.kind) {
    case 'signed-out':
      if (why.reason === 'rejected') return { short: t('chrome.engine.banner.keyRejected'), text: t('chrome.engine.banner.keyRejected'), glyph: 'x' }
      if (why.reason === 'no-key') return { short: t('composer.provider.noKey'), text: t('composer.provider.noKey'), glyph: 'x' }
      if (why.reason === 'terms') return { short: t('schedules.run.termsChanged'), text: t('schedules.run.termsChangedText'), glyph: 'x' }
      if (why.reason === 'org-ended')
        return { short: t('schedules.run.orgSignInEnded'), text: t('schedules.run.orgSignInEndedText'), glyph: 'x', fix: 'sign-in' }
      return { short: t('schedules.run.signedOut'), text: t('schedules.run.signedOutText'), glyph: 'x', fix: 'sign-in', title: t('schedules.run.engineSignedOut', { engine: ENGINE_NAME[why.engine] }) }
    case 'usage-limit':
      return { short: t('schedules.run.usageLimit'), text: usageLimitText(why.resetsAt), glyph: 'clock', title: t('schedules.run.engineAtLimit', { engine: ENGINE_NAME[why.engine] }) }
    case 'engine-unavailable': {
      const text = t('schedules.run.engineUnavailable', { engine: ENGINE_NAME[why.engine] })
      return { short: text, text, glyph: 'x' }
    }
    case 'model-unavailable':
      return { short: t('schedules.run.modelGone'), text: t('schedules.run.modelGoneText'), glyph: 'x', fix: 'choose-model', title: t('schedules.run.modelGoneTitle', { model: why.model }) }
    case 'folder-missing':
      return { short: t('schedules.run.folderMissing'), text: t('schedules.run.folderMissingText'), glyph: 'x', title: t('schedules.run.pathMissing', { path: why.path }) }
    case 'bypass-not-allowed':
      return { short: t('schedules.run.notInBypass'), text: t('schedules.run.bypassNotAllowed'), glyph: 'x', title: t('schedules.run.bypassTitle') }
    case 'error':
      return { short: t('schedules.run.didntStart'), text: t('schedules.run.anError'), glyph: 'x', title: why.message }
    default:
      return { short: t('schedules.run.didntStart'), text: t('schedules.run.unknownReason'), glyph: 'x' }
  }
}

const usageLimitText = (resetsAt: number | undefined): string =>
  resetsAt ? getT()('schedules.run.usageLimitReset', { time: clock(resetsAt) }) : getT()('schedules.run.usageLimitText')

function liveLine(live: RunLive): RunLine {
  const t = getT()
  if (live.status === 'awaiting-permission') return { glyph: 'perm', text: t('schedules.run.needsYou'), tone: 'need' }
  if (live.status === 'awaiting-input') return { glyph: 'ask', text: t('schedules.run.needsYou'), tone: 'need' }
  return { glyph: 'run', text: t('schedules.run.running'), tone: 'fact' }
}

function doneLine(run: ScheduledRun, live: RunLive): RunLine {
  const said = firstLine(run.gist ?? run.reply ?? '')
  return { glyph: live.unseen ? 'done' : 'idle', text: said || getT()('schedules.run.finished'), tone: said ? 'reply' : 'fact' }
}

export function runLine(run: ScheduledRun, live: RunLive, newest: boolean): RunLine {
  const t = getT()
  switch (run.outcome) {
    case 'running':
      return liveLine(live)
    case 'done':
      return doneLine(run, live)
    case 'skipped':
      return { glyph: 'dash', text: t('schedules.run.skipped'), tone: 'fact' }
    case 'failed': {
      if (run.why?.kind !== 'signed-out') return { glyph: 'error', text: t('schedules.run.failedSession'), tone: 'fact', ...whyTitle(run.why) }
      const n = notStarted(run.why)
      return { glyph: 'error', text: n.title ?? n.short, tone: 'fact', ...(newest && n.fix ? { fix: n.fix } : {}) }
    }
    case 'stopped':
      return { glyph: 'halt', text: t(run.why?.kind === 'app-quit' ? 'schedules.run.stoppedQuit' : 'schedules.run.stopped'), tone: 'fact' }
    case 'not-started': {
      const n = notStarted(run.why)
      return { glyph: n.glyph, text: t('schedules.run.notStarted', { reason: n.text }), tone: 'fact', ...(n.title ? { title: n.title } : {}), ...(newest && n.fix ? { fix: n.fix } : {}) }
    }
  }
}

const whyTitle = (why: RunWhy | undefined): { title?: string } => (why?.kind === 'error' ? { title: why.message } : {})
