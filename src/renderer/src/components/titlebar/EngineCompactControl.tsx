// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { ENGINE_COMPACT_STOPS, compactAtFor, engineFirePoint, type ExternalEngine } from '@shared/protocol'
import { ENGINES } from '@shared/engines'
import { useStore } from '../../store'
import { trace } from '../lib/trace'
import { fmtCount } from './context-readout'
import { StopSlider } from './StopSlider'
import { useT } from '../../i18n'

const log = trace('app')

const OWN = 0

export function EngineCompactControl({
  sessionId,
  engine,
  window,
  pct,
  at
}: {
  sessionId: string
  engine: ExternalEngine
  window: number
  pct: number
  at: number
}): React.JSX.Element {
  const key = ENGINES[engine].settingsKeys!.compact
  const override = useStore((s) => s.sessions.find((x) => x.id === sessionId)?.options?.compactAt ?? null)
  const inherited = useStore((s) => {
    const pid = s.sessions.find((x) => x.id === sessionId)?.projectId
    return s.projects.find((p) => p.id === pid)?.settings?.[key] ?? (s[key] || undefined)
  })
  const setSessionOption = useStore((s) => s.setSessionOption)
  const t = useT()

  const values = [...ENGINE_COMPACT_STOPS[engine].filter((v) => engineFirePoint(v, window) !== undefined), OWN]
  const stops = values.map((value) => ({ value, at: value === OWN ? window : value }))
  const fallback = compactAtFor(engine, inherited, window)
  const current = override ?? fallback
  const idx = values.includes(current) ? values.indexOf(current) : values.length - 1

  const pick = (i: number): void => {
    const v = values[i]!
    const next = v === fallback ? null : v
    if (next === override) return
    log('auto-compact-at', { sessionId, value: next })
    setSessionOption(sessionId, { compactAt: next })
  }

  return (
    <StopSlider
      window={window}
      pct={pct}
      at={at}
      stops={stops}
      idx={idx}
      enabled
      label={t('chrome.ctx.thresholdLabel')}
      valueText={idx === values.length - 1 ? t('chrome.ctx.engineOwn', { engine: ENGINES[engine].name }) : fmtCount(at)}
      onPick={pick}
    />
  )
}
