// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { UsageEngine, UsageGuardrails } from '@shared/protocol'
import { isExternalEngine } from '@shared/engines'
import { formatTokens } from '../../store'
import { RowMark } from './EngineSeg'
import { useT } from '../../i18n'

export function GuardrailsCard({
  guardrails,
  engine,
  marks
}: {
  guardrails: UsageGuardrails | null
  engine: UsageEngine
  marks: boolean
}): React.JSX.Element | null {
  const t = useT()
  if (!guardrails || (engine !== 'all' && isExternalEngine(engine)) || guardrails.autoCompactions === 0) return null
  return (
    <>
      <div className="section-lbl">
        <span className="lbl">{t('schedules.insights.guard.title')}</span>
        {marks && <RowMark engine="claude" />}
      </div>
      <div className="proof">
        <div className="proof-cols">
          <span>{t('schedules.insights.guard.eventClass')}</span>
          <span className="pc-n">{t('schedules.insights.guard.counted')}</span>
          <span className="pc-t">{t('schedules.insights.tokens')}</span>
        </div>
        <div className="proof-row" data-tip={t('schedules.insights.guard.avoided')}>
          <span className="pr-what">
            <b>{t('schedules.insights.guard.autoCompaction')}</b>
          </span>
          <span className="pr-n">
            <b>{guardrails.autoCompactions}</b>
          </span>
          <span className="pr-v">
            <strong>{formatTokens(guardrails.tokensAvoided)}</strong>
          </span>
        </div>
      </div>
      <div className="proof-foot">
        <button className="pr-method" data-tip={t('schedules.insights.guard.method')}>
          {t('schedules.insights.guard.methodLink')}
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2 6h7M6.5 2.5 10 6 6.5 9.5" />
          </svg>
        </button>
      </div>
    </>
  )
}
