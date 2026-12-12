// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { AgentEngine, PluginCatalog, PluginOffer } from '@shared/protocol'
import { useT } from '../../i18n'
import { FilterField } from '../lib/FilterField'
import { Facts } from '../lib/FactDot'
import { bringsLine } from './plugin-copy'
import { reasonOf } from './usePluginRoster'
import { Button } from '../controls'

const api = window.api

export interface PluginPickerProps {
  engine: AgentEngine
  projectId: string
  failures: Record<string, string>
  installing: string | null
  onBack(): void
  onInstall(offer: PluginOffer): void
}

function Offer({ o, failure, installing, onInstall }: { o: PluginOffer; failure?: string | undefined; installing: boolean; onInstall(): void }) {
  const t = useT()
  return (
    <div className="plg-offer">
      <b>{o.name}</b>
      {o.description && <span className="what">{o.description}</span>}
      {!o.installed && o.parts && o.parts.length > 0 && (
        <span className="brings">
          <Facts text={bringsLine({ parts: o.parts })} />
        </span>
      )}
      <span className="r">
        {o.installed ? (
          <span className="done">{t('settings.plugins.installed')}</span>
        ) : (
          <Button small disabled={installing} onClick={onInstall}>
            {installing ? t('settings.plugins.installing') : t('settings.plugins.install.go')}
          </Button>
        )}
      </span>
      {failure && (
        <div className="plg-err">
          {t('settings.plugins.installFailed')}<code>{failure}</code>
        </div>
      )}
    </div>
  )
}

export function PluginPicker({ engine, projectId, failures, installing, onBack, onInstall }: PluginPickerProps) {
  const [catalog, setCatalog] = useState<PluginCatalog | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [picked, setPicked] = useState<string | undefined>()
  const [q, setQ] = useState('')
  const t = useT()

  const read = (): void => {
    setFailed(null)
    setCatalog(null)
    api.pluginCatalog(engine, projectId).then(setCatalog, (e: unknown) => setFailed(reasonOf(e)))
  }
  useEffect(read, [engine, projectId])

  const markets = catalog?.marketplaces ?? []
  const market = markets.find((m) => m.name === picked) ?? markets[0]
  const needle = q.trim().toLowerCase()
  const offers = (market?.plugins ?? []).filter((o) => !needle || `${o.name} ${o.description ?? ''}`.toLowerCase().includes(needle))

  const body = (): React.ReactNode => {
    if (failed !== null)
      return (
        <div className="plg-whole">
          <b>{t('settings.plugins.marketsFailed')}</b>
          <code>{failed}</code>
          <Button small onClick={read}>
            {t('settings.tryAgain')}
          </Button>
        </div>
      )
    if (!catalog) return <div className="plg-whole reading">{t('settings.plugins.reading')}</div>
    if (!market) return <p className="plg-none">{t('settings.plugins.noMarkets')}</p>
    if (market.failure)
      return (
        <div className="plg-whole">
          <b>{t('settings.plugins.marketFailed', { name: market.name })}</b>
          <code>{market.failure}</code>
          <Button small onClick={read}>
            {t('settings.tryAgain')}
          </Button>
        </div>
      )
    if (market.plugins.length === 0) return <p className="plg-none">{t('settings.plugins.emptyMarket', { name: market.name })}</p>
    if (offers.length === 0) return <p className="plg-none">{t('settings.plugins.noMatch', { q })}</p>
    return offers.map((o) => <Offer key={o.id} o={o} failure={failures[o.id]} installing={installing === o.id} onInstall={() => onInstall(o)} />)
  }

  return (
    <>
      <div className="plg-pick-top">
        <button type="button" className="plg-back" onClick={onBack}>
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M7.5 2 3.5 6l4 4" />
          </svg>
          {t('settings.plugins.title')}
        </button>
        {market && (
          <FilterField
            icon
            placeholder={t('settings.plugins.filterMarket', { name: market.name })}
            aria-label={t('settings.plugins.filterMarketAria')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onClear={() => setQ('')}
          />
        )}
      </div>
      {markets.length > 0 && (
        <div className="plg-pick-mk">
          <div className="seg" role="radiogroup" aria-label={t('settings.plugins.marketplace')}>
            {markets.map((m) => (
              <button
                type="button"
                key={m.name}
                role="radio"
                aria-checked={m === market}
                className={m === market ? 'active' : ''}
                onClick={() => (setPicked(m.name), setQ(''))}
              >
                {m.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="plg-cat">{body()}</div>
    </>
  )
}
