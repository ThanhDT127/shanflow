// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../../store'
import { absoluteTime, relShort } from '../../../store/helpers'
import { modelShortLabel } from '../../lib/model-label'
import { fmtDuration } from '../../lib/format'
import { FactDot, Facts } from '../../lib/FactDot'
import { useNow } from '../../lib/useNow'
import { useT } from '../../../i18n'

export const turnElapsed = (ms: number): string => fmtDuration(Math.round(ms / 1000))

const joined = (parts: string[], by: string): string => parts.filter(Boolean).join(by)

export function TurnStat({ anchorId, turnAt }: { anchorId: string; turnAt?: number | undefined }) {
  const t = useT()
  const now = useNow(!!turnAt)
  const work = useStore((s) => s.turnWork[anchorId])
  const model = useStore((s) => {
    const m = s.turnWork[anchorId]?.model
    return m ? modelShortLabel(m, s.supportedModels) : ''
  })
  const from = useStore((s) => {
    const r = s.turnWork[anchorId]?.rerouted
    return r ? modelShortLabel(r.from, s.supportedModels) : ''
  })
  let mark = ''
  let why = ''
  if (work?.rerouted) {
    mark = t('thread.stat.reroutedWord')
    why = t(work.rerouted.reason === 'safety' ? 'thread.stat.reroutedSafety' : 'thread.stat.rerouted', { to: model, from })
  } else if (work?.fallback) {
    mark = t('thread.stat.fallback')
    why = t('thread.stat.fallbackTip')
  }
  const ran = joined([model, mark], ' · ')
  const ago = turnAt ? t('thread.turn.ago', { time: relShort(turnAt, now) }) : ''
  if (!ran && !ago) return null
  const tip = joined([joined([ran, ago], ' · '), why, turnAt ? absoluteTime(turnAt) : ''], '\n')
  return (
    <span className="turn-stat num" data-tip={tip}>
      {ran && (
        <span className="ts-ran">
          <Facts text={ran} />
        </span>
      )}
      {ago && (
        <span className="ts-ago">
          {ran && <FactDot />}
          {ago}
        </span>
      )}
    </span>
  )
}
