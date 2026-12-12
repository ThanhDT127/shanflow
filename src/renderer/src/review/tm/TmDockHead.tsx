// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { TimelinePoint } from './contract'
import { useRef } from 'react'
import { scopeValueLabel, type TimelineScope } from './timelineScope'
import { TimelineScopePicker } from './TimelineScopePicker'
import { TmClock } from '../../components/review/DockHead'
import { FactDot } from '../../components/lib/FactDot'
import { useHeadYield } from '../../components/review/headYield'
import { useT } from '../../i18n'

export function TmDockHead({
  allPoints,
  count,
  scope,
  onScope,
  onExit
}: {
  allPoints: TimelinePoint[]
  count: number
  scope: TimelineScope
  onScope: (scope: TimelineScope) => void
  onExit: () => void
}) {
  const t = useT()
  const sum = t('review.tm.points', { count })
  const ref = useRef<HTMLDivElement>(null)
  const step = useHeadYield(ref, `${scopeValueLabel(scope, t)}|${sum}`)
  return (
    <div className={`dock-head tm-head${step ? ` y${step}` : ''}`} ref={ref}>
      <TimelineScopePicker points={allPoints} scope={scope} onScope={onScope} tip={step ? t('review.tm.headTip', { scope: scopeValueLabel(scope, t), sum }) : undefined} />
      <span className="sc-dot" aria-hidden="true">
        <FactDot />
      </span>
      <span className="tm-sum">{sum}</span>
      <span className="dspacer" />
      {}
      <button className="tm-exit" data-tip={t('review.tm.exit.tip')} aria-label={t('review.tm.exit.tip')} onClick={onExit}>
        <TmClock />
        {t('review.tm.exit')}
      </button>
    </div>
  )
}
