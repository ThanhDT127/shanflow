// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment, useId, useRef } from 'react'
import type { AgentEngine, PluginOffer, PluginView } from '@shared/protocol'
import { getT, useT } from '../../i18n'
import { FactDot } from '../lib/FactDot'
import { onEscape } from '../lib/overlay/escape'
import { useConfirmKeys } from '../lib/overlay/useConfirmKeys'
import { richT } from '../../i18n/rich'
import { bringsSentence, countsOf, plural } from './plugin-copy'
import { Button } from '../controls'

export interface PluginAsk {
  title: string
  facts: React.ReactNode
  go: string
  tip: string
  danger?: boolean
  run(): void
}

const from = (marketplace: string, ...rest: string[]): React.ReactNode => (
  <>
    {richT(getT(), 'settings.plugins.fromMarket', { marketplace: <b>{marketplace}</b> })}
    {rest.filter(Boolean).map((s, i) => (
      <Fragment key={i}>
        <FactDot />
        {s}
      </Fragment>
    ))}
  </>
)

export function installAsk(engine: AgentEngine, o: PluginOffer, run: () => void, marketplace = o.marketplace): PluginAsk {
  const parts = o.parts ?? []
  const t = getT()
  const runs = t(engine === 'codex' && parts.some((p) => p.kind === 'hooks') ? 'settings.plugins.install.hooksRun' : 'settings.plugins.install.codeRuns')
  const brings = countsOf(parts).map(({ kind, n }) => plural(n, kind)).join(', ')
  return {
    title: t('settings.plugins.install.title', { name: o.title ?? o.name }),
    facts: from(marketplace, brings, runs),
    go: t('settings.plugins.install.go'),
    tip: t('settings.plugins.install.tip'),
    run
  }
}

export function trustAsk(p: PluginView, run: () => void): PluginAsk {
  const t = getT()
  const hooks = plural(p.parts.filter((x) => x.kind === 'hooks').length, 'hooks')
  return {
    title: t('settings.plugins.trust.title', { name: p.name }),
    facts: from(p.marketplace, hooks, t('settings.plugins.trust.runs')),
    go: t('settings.plugins.trust.go'),
    tip: t('settings.plugins.trust.tip'),
    run
  }
}

export function uninstallAsk(p: PluginView, run: () => void): PluginAsk {
  const t = getT()
  const what = bringsSentence(p.parts)
  return {
    title: t('settings.plugins.uninstall.title', { name: p.name }),
    facts: what ? t('settings.plugins.uninstall.facts', { what }) : t('settings.plugins.uninstall.factsIt'),
    go: t('settings.plugins.uninstall.go'),
    tip: t('settings.plugins.uninstall.tip'),
    danger: true,
    run
  }
}

export function PluginSheet({ ask, onCancel }: { ask: PluginAsk; onCancel(): void }) {
  const ref = useRef<HTMLDivElement>(null)
  const factsId = useId()
  const t = useT()
  useConfirmKeys(ref, true)
  return (
    <div className="exit-scrim" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div
        ref={ref}
        className="sheet plg-sheet"
        role={ask.danger ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-label={ask.title}
        aria-describedby={factsId}
        tabIndex={-1}
        onKeyDown={onEscape(onCancel)}
      >
        <div className="sheet-head">
          <b>{ask.title}</b>
        </div>
        <div className="sheet-body" id={factsId}>
          {ask.facts}
        </div>
        <div className="sheet-actions">
          <Button variant="default" keys={{ key: 'Escape' }} autoFocus onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button variant={ask.danger ? 'danger' : 'secondary'} tip={ask.tip} onClick={ask.run}>
            {ask.go}
          </Button>
        </div>
      </div>
    </div>
  )
}
