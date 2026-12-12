// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SmartRunAsk, SmartRunView } from '@shared/protocol'
import { relAgo } from '../lib/rel-time'
import { getT } from '../../i18n'

export function fmtElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`
}

export function runDisabledReason(run: SmartRunView): string | null {
  if (run.status === 'analyzing') return getT()('composer.run.disabled.analyzing')
  if (!run.steps.length) return getT()('composer.run.disabled.noCommand')
  return null
}

export const pendingAsks = (run: SmartRunView): SmartRunAsk[] =>
  (run.asks ?? []).filter((a) => !run.allowed?.includes(a.step))

export const asksFirst = (run: SmartRunView): boolean => pendingAsks(run).length > 0

export function stopRunTip(run: SmartRunView): string | undefined {
  return run.stop ? getT()('composer.run.stopTip') : undefined
}

export function fmtDuration(ms: number): string {
  return ms < 60_000 ? `${(ms / 1000).toFixed(1)}s` : `${(ms / 60_000).toFixed(1)}m`
}

export function fmtShort(ms: number): string {
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s}s`
  return s < 3600 ? `${Math.floor(s / 60)}m` : `${Math.floor(s / 3600)}h`
}

export const runVerb = (run: SmartRunView): string => getT()(run.type === 'service' ? 'composer.run.verb.start' : 'composer.run.verb.run')

export function readyAddress(run: SmartRunView): { host: string; url: string } | null {
  if (run.status !== 'running' || run.service?.state !== 'ready') return null
  const url = run.service.url
  return { host: url.replace(/^https?:\/\//, '').replace(/\/$/, ''), url }
}

export interface RowEnd {
  text: string
  tip?: string
}

export function settledEnd(run: SmartRunView): RowEnd | null {
  const t = getT()
  if (run.status === 'analyzing') return { text: t('composer.run.end.analyzing') }
  const last = run.lastResult
  if (!last || run.status === 'running' || run.status === 'idle') return null
  const ago = relAgo(last.at)
  if (run.status === 'stopped') return { text: ago, tip: t('composer.run.end.stoppedTip', { took: fmtShort(last.durationMs), ago }) }
  const exit = String(last.exitCode ?? '?')
  if (run.type === 'service')
    return { text: t('composer.run.end.exit', { exit }), tip: t('composer.run.end.crashedTip', { exit, took: fmtShort(last.durationMs), ago }) }
  if (run.status === 'failed')
    return { text: t('composer.run.end.exit', { exit }), tip: t('composer.run.end.failedTip', { exit, took: fmtDuration(last.durationMs), ago }) }
  return { text: ago, tip: t('composer.run.end.passedTip', { took: fmtDuration(last.durationMs), ago }) }
}

export const unseenTip = (): string => getT()('composer.run.unseenTip')
