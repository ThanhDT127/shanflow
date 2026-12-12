// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { LARGE_CONTEXT_WINDOW } from '@shared/protocol'
import { relAgo, useStore } from '../../store'
import { asideTokens } from '../../store/aside-selectors'
import type { SessionUsage } from '../../store/usage-types'
import { trace } from '../lib/trace'
import { burnChipTitle, type lastBurnOf } from '../lib/burn'
import { modelShortLabel } from '../lib/model-label'
import { PROVIDERS, parseProviderModel } from '@shared/providers'
import { CeilingControl } from './CeilingControl'
import { fmtCount, type ContextReadout } from './context-readout'
import { FactDot } from '../lib/FactDot'
import { useT } from '../../i18n'
import { NODE, withNodes } from '../../i18n/rich'

const log = trace('app')

export function ContextPanel({
  sessionId,
  usage,
  readout,
  burn,
  onLeave
}: {
  sessionId: string
  usage: SessionUsage
  readout: ContextReadout
  burn: ReturnType<typeof lastBurnOf>
  onLeave: () => void
}): React.JSX.Element {
  const modelValue = useStore((s) => s.effectiveOptions(sessionId).model)
  const providerOf = useStore((s) => parseProviderModel(s.effectiveOptions(sessionId).model).provider)
  const supportedModels = useStore((s) => s.supportedModels)
  const lastCompaction = useStore((s) => s.lastCompaction[sessionId])
  const projectId = useStore((s) => s.sessions.find((x) => x.id === sessionId)?.projectId)
  const openUsage = useStore((s) => s.openUsage)
  const asideSpent = useStore((s) => asideTokens(s.asides[sessionId]))

  const { window, pct, compactAt, remaining } = readout
  const totalTokens = usage.tokens + asideSpent
  const t = useT()
  const reach = (action: string): void => {
    log('context-meter', { action })
    if (projectId) openUsage(projectId)
    onLeave()
  }

  return (
    <>
      <div className="ctxp-line">
        <span className="ctxp-pct num">{pct}%</span>
        <CeilingControl sessionId={sessionId} window={window} pct={pct} at={compactAt} />
        <span
          className="ctxp-win num"
          data-tip={modelShortLabel(parseProviderModel(modelValue).model, supportedModels)}
        >
          {fmtCount(window)}
        </span>
      </div>
      <div className="ctxp-body">
        <div className="ctxp-row">
          <span className="k">
            {withNodes(t('chrome.ctx.autoCompactsAt', { at: NODE[0] }), <b className="cur num">{fmtCount(compactAt)}</b>)}
            {window < LARGE_CONTEXT_WINDOW && (
              <span data-tip={t('chrome.ctx.fixedBelow')}>
                <FactDot />
                {t('chrome.ctx.fixed')}
              </span>
            )}
          </span>
          <span className="v num">{remaining > 0 ? t('chrome.ctx.left', { n: fmtCount(remaining) }) : t('chrome.ctx.onNextSend')}</span>
        </div>
        {lastCompaction && (
          <button
            type="button"
            className="ctxp-row ctxp-go"
            data-tip={[
              lastCompaction.preTokens != null && lastCompaction.postTokens != null
                ? `${fmtCount(lastCompaction.preTokens)} → ${fmtCount(lastCompaction.postTokens)}`
                : null,
              lastCompaction.initiator
            ]
              .filter(Boolean)
              .join(' · ') || t('chrome.ctx.compactionRecord')}
            onClick={() => reach('compaction-record')}
          >
            <span className="k">{t('chrome.ctx.lastCompaction')}</span>
            <span className="v">{relAgo(lastCompaction.at)}</span>
            <span className="go">↗</span>
          </button>
        )}
        {burn && (
          <button
            type="button"
            className="ctxp-row ctxp-go"
            data-tip={burnChipTitle(burn)}
            onClick={() => reach('burn-record')}
          >
            <span className="k">{t('chrome.ctx.lastColdWrite')}</span>
            <span className="v num">{fmtCount(burn.tokens)}</span>
            <span className="go">↗</span>
          </button>
        )}
      </div>
      {totalTokens > 0 && (
        <div className="ctxp-foot">
          <div className="ctxp-row">
            <span className="k">{t('chrome.ctx.sessionTotal')}</span>
            <span
              className="v num"
              data-tip={asideSpent > 0 ? t('chrome.ctx.estimateAside', { n: fmtCount(asideSpent) }) : t('chrome.ctx.estimate')}
            >
              {t('chrome.ctx.tokens', { n: fmtCount(totalTokens) })}
              <FactDot />
              {providerOf ? t('chrome.ctx.billedVia', { provider: PROVIDERS[providerOf].label }) : `$${usage.costUsd.toFixed(2)}`}
            </span>
          </div>
        </div>
      )}
    </>
  )
}
