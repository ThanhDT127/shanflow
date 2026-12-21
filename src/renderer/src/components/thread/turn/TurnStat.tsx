// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ModelReroute } from '@shared/protocol'
import { useStore } from '../../../store'
import { modelShortLabel } from '../../lib/model-label'
import { fmtDuration, fmtTokens } from '../../lib/format'
import { FactDot } from '../../lib/FactDot'
import { getT, useT } from '../../../i18n'

export const turnElapsed = (ms: number): string => fmtDuration(Math.round(ms / 1000))

const rerouteTitle = (to: string, from: string, reason: ModelReroute['reason']): string =>
  getT()(reason === 'safety' ? 'thread.stat.reroutedSafety' : 'thread.stat.rerouted', { to, from })

export function TurnStat({ anchorId }: { anchorId: string }) {
  const t = useT()
  const work = useStore((s) => s.turnWork[anchorId])
  const model = useStore((s) => {
    const m = s.turnWork[anchorId]?.model
    return m ? modelShortLabel(m, s.supportedModels) : ''
  })
  const from = useStore((s) => {
    const r = s.turnWork[anchorId]?.rerouted
    return r ? modelShortLabel(r.from, s.supportedModels) : ''
  })
  if (!work) return null
  const dur = turnElapsed(work.durationMs)
  const tok = fmtTokens(work.tokens)
  const fallback = !!work.fallback
  const title = work.rerouted
    ? rerouteTitle(model, from, work.rerouted.reason)
    : fallback
      ? t('thread.stat.fallbackTip')
      : undefined
  return (
    <span className="turn-stat num" data-tip={title}>
      {model && (
        <>
          {model}
          <FactDot />
        </>
      )}
      {fallback && (
        <>
          <span className="ts-fallback">{t('thread.stat.fallback')}</span>
          <FactDot />
        </>
      )}
      {work.rerouted && (
        <>
          <span className="ts-rerouted">{t('thread.stat.reroutedWord')}</span>
          <FactDot />
        </>
      )}
      {t('thread.stat.worked', { dur })}
      <FactDot />
      {t('thread.thinking.tokens', { count: work.tokens, tokens: tok })}
    </span>
  )
}
