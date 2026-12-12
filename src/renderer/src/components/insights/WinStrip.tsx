// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { formatTokens, cacheHitPct } from '../../store'
import type { UsageCost, UsageStats } from '@shared/protocol'
import { fmtUsd, unpricedNote } from './cost'
import { FactDot } from '../lib/FactDot'
import { getT, useT } from '../../i18n'

export function coldReadRecord(coldWrites: UsageStats['coldWrites']): string {
  return getT()('schedules.insights.strip.coldRecord', { count: coldWrites.count, size: formatTokens(coldWrites.tokens) })
}

function warmTip(stats: UsageStats): string {
  const teaching = getT()('schedules.insights.strip.warmTeaching')
  return stats.caps.coldWrites ? `${teaching} ${coldReadRecord(stats.coldWrites)}` : teaching
}

function CostTile({ cost }: { cost: UsageCost }): React.JSX.Element {
  const t = useT()
  const note = unpricedNote(cost.unpriced)
  return (
    <div className="stat" data-tip={note ?? t('schedules.insights.strip.notBill')}>
      <span className="lbl">{t('schedules.insights.cost')}</span>
      <span className="num">{fmtUsd(cost.usd)}</span>
      <span className="sub">
        {t('schedules.insights.strip.listPrice')}
        {note && (
          <>
            <FactDot />
            {t('schedules.insights.strip.partial')}
          </>
        )}
      </span>
    </div>
  )
}

export function WinStrip({ stats }: { stats: UsageStats }): React.JSX.Element {
  const t = useT()
  const { caps } = stats
  return (
    <div className="win-strip">
      <div className="stat" data-tip={t(caps.cacheReads ? 'schedules.insights.strip.tokensTipCache' : 'schedules.insights.strip.tokensTip')}>
        <span className="lbl">{t('schedules.insights.tokens')}</span>
        <span className="num">{formatTokens(stats.totalTokens)}</span>
      </div>
      <CostTile cost={stats.cost} />
      <div className="stat">
        <span className="lbl">{t('schedules.insights.sessions')}</span>
        <span className="num">{stats.sessionCount}</span>
        <span className="sub">{t('schedules.insights.strip.turns', { count: stats.turns })}</span>
      </div>
      {caps.cacheReads && (
        <div className="stat">
          <span className="lbl">{t('schedules.insights.warmReads')}</span>
          <span className="num">{cacheHitPct(stats.cacheReadInputTokens, stats.totalInputTokens)}</span>
          <span className="info-i" data-tip={warmTip(stats)}>
            i
          </span>
        </div>
      )}
    </div>
  )
}
