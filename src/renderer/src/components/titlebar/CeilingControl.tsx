// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { AUTO_COMPACT_BUFFER, AUTO_COMPACT_DEFAULT_AT, LARGE_CONTEXT_WINDOW } from '@shared/protocol'
import { useStore } from '../../store'
import { trace } from '../lib/trace'
import { CEILING_STOPS } from '../settings/ceiling'
import { fmtCount } from './context-readout'
import { StopSlider } from './StopSlider'
import { useT } from '../../i18n'

const log = trace('app')

const nearestStop = (v: number): number =>
  CEILING_STOPS.reduce((best, n, i) => (Math.abs(n - v) < Math.abs(CEILING_STOPS[best]! - v) ? i : best), 0)

export function CeilingControl({
  sessionId,
  window,
  pct,
  at
}: {
  sessionId: string
  window: number
  pct: number
  at: number
}): React.JSX.Element {
  const override = useStore(
    (s) => s.sessions.find((x) => x.id === sessionId)?.options?.autoCompactCeiling ?? null
  )
  const projectCeiling = useStore((s) => {
    const pid = s.sessions.find((x) => x.id === sessionId)?.projectId
    return s.projects.find((p) => p.id === pid)?.settings?.autoCompactCeiling ?? null
  })
  const appCeiling = useStore((s) => s.autoCompactCeiling)
  const t = useT()
  const setSessionOption = useStore((s) => s.setSessionOption)

  const inherited = projectCeiling ?? (appCeiling || AUTO_COMPACT_DEFAULT_AT)
  const stops = CEILING_STOPS.map((value) => ({ value, at: Math.min(value, window - AUTO_COMPACT_BUFFER) }))

  const pick = (i: number): void => {
    const v = CEILING_STOPS[i]!
    const next = v === inherited ? null : v
    if (next === override) return
    log('auto-compact-ceiling', { sessionId, value: next })
    setSessionOption(sessionId, { autoCompactCeiling: next })
  }

  return (
    <StopSlider
      window={window}
      pct={pct}
      at={at}
      stops={stops}
      idx={nearestStop(override ?? inherited)}
      enabled={window >= LARGE_CONTEXT_WINDOW}
      label={t('chrome.ctx.thresholdLabel')}
      valueText={fmtCount(at)}
      onPick={pick}
    />
  )
}
