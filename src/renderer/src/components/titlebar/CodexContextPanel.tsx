// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ExternalEngine } from '@shared/protocol'
import { relAgo, useStore, type CompactMeta } from '../../store'
import type { SessionUsage } from '../../store/usage-types'
import { planShort } from '../engines/pay-line'
import { fmtCount, type ContextReadout } from './context-readout'
import { FactDot } from '../lib/FactDot'
import { EngineCompactControl } from './EngineCompactControl'
import { compactLine } from '../thread/turn/CompactionDivider'
import { useT } from '../../i18n'
import { NODE, withNodes } from '../../i18n/rich'

export const compactionTitle = (c: CompactMeta): string =>
  [
    c.preTokens != null && c.postTokens != null ? `${fmtCount(c.preTokens)} → ${fmtCount(c.postTokens)}` : null,
    compactLine(c).word
  ]
    .filter(Boolean)
    .join(' · ')

export function CodexContextPanel({
  sessionId,
  usage,
  readout,
  engine
}: {
  sessionId: string
  usage: SessionUsage
  readout: ContextReadout
  engine: ExternalEngine
}): React.JSX.Element {
  const lastCompaction = useStore((s) => s.lastCompaction[sessionId])
  const pay = useStore((s) => planShort(s.engineAuth[engine]))
  const { window, pct, known, compactAt, remaining } = readout
  const tokens = fmtCount(usage.contextTokens)
  const own = compactAt >= window
  const t = useT()

  return (
    <>
      {known ? (
        <div className="ctxp-line">
          <span className="ctxp-pct num">{pct}%</span>
          <EngineCompactControl sessionId={sessionId} engine={engine} window={window} pct={pct} at={compactAt} />
          <span className="ctxp-win num">{fmtCount(window)}</span>
        </div>
      ) : (
        <div className="ctxp-line">
          <span className="ctxp-pct num">
            {t('chrome.ctx.inContext', { tokens })}
            <FactDot />
            {t('chrome.ctx.windowUnknown')}
          </span>
        </div>
      )}
      <div className="ctxp-body">
        {own || !known ? (
          <div className="ctxp-row">
            <span className="k">{t('chrome.ctx.compactsNearLimit')}</span>
          </div>
        ) : (
          <div className="ctxp-row">
            <span className="k">{withNodes(t('chrome.ctx.autoCompactsAt', { at: NODE[0] }), <b className="cur num">{fmtCount(compactAt)}</b>)}</span>
            <span className="v num">{remaining > 0 ? t('chrome.ctx.left', { n: fmtCount(remaining) }) : t('chrome.ctx.onNextSend')}</span>
          </div>
        )}
        {lastCompaction && (
          <div className="ctxp-row" data-tip={compactionTitle(lastCompaction)}>
            <span className="k">{t('chrome.ctx.lastCompaction')}</span>
            <span className="v">{relAgo(lastCompaction.at)}</span>
          </div>
        )}
      </div>
      {usage.tokens > 0 && (
        <div className="ctxp-foot">
          <div className="ctxp-row">
            <span className="k">{t('chrome.ctx.sessionTotal')}</span>
            <span className="v num" data-tip={t('chrome.ctx.inputOutput')}>
              {t('chrome.ctx.tokens', { n: fmtCount(usage.tokens) })}
              {pay && (
                <>
                  <FactDot />
                  {pay}
                </>
              )}
            </span>
          </div>
        </div>
      )}
    </>
  )
}
