// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, useState } from 'react'
import type { AgentEngine, PluginView } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { changedSinceOpen, pluginKey } from '../../store/slices/plugins'
import { FilterField } from '../lib/FilterField'
import { matches } from './plugin-copy'
import { PluginRow } from './PluginRow'
import type { PluginRosterState } from './usePluginRoster'
import { Button } from '../controls'

const FILTER_PAST = 6

export interface PluginListProps {
  engine: AgentEngine
  state: PluginRosterState
  focus?: string | undefined
  onInstall(): void
  onUninstall(p: PluginView): void
  onTrust(p: PluginView): void
  onOpenServer?: ((p: PluginView, server: string) => void) | undefined
}

const isFocus = (p: PluginView, focus: string | undefined): boolean => focus !== undefined && (p.id === focus || p.name === focus)

function Whole({ state, onInstall, canInstall }: Pick<PluginListProps, 'state' | 'onInstall'> & { canInstall: boolean }) {
  const t = useT()
  if (state.failed !== null)
    return (
      <div className="plg-whole">
        <b>{t('settings.plugins.loadFailed')}</b>
        <code>{state.failed}</code>
        <Button small onClick={state.read}>
          {t('settings.tryAgain')}
        </Button>
      </div>
    )
  if (!state.roster) return <div className="plg-whole reading">{t('settings.plugins.reading')}</div>
  return (
    <div className="plg-whole">
      <b>{t('settings.plugins.noneInstalled')}</b>
      {canInstall && (
        <Button small onClick={onInstall}>
          {t('settings.plugins.installButton')}
        </Button>
      )}
    </div>
  )
}

export function PluginList({ engine, state, focus, onInstall, onUninstall, onTrust, onOpenServer }: PluginListProps) {
  const changes = useStore((s) => s.pluginChanges)
  const t = useT()
  const [q, setQ] = useState('')
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const [marked, setMarked] = useState<string | undefined>()
  const landed = useRef<string | undefined>(undefined)
  const markets = state.roster?.marketplaces ?? []
  const all = markets.flatMap((m) => m.plugins)
  const canInstall = state.roster?.capabilities.catalog !== false

  useEffect(() => {
    const target = landed.current === focus ? undefined : all.find((p) => isFocus(p, focus))
    if (!target) return
    landed.current = focus
    setOpened((o) => new Set(o).add(target.id))
    setMarked(target.id)
    requestAnimationFrame(() => document.querySelector(`.plg[data-id="${CSS.escape(target.id)}"]`)?.scrollIntoView({ block: 'center' }))
  }, [state.roster, focus])
  useEffect(() => {
    if (!marked) return
    const t = setTimeout(() => setMarked(undefined), 1800)
    return () => clearTimeout(t)
  }, [marked])

  if (!state.roster || (all.length === 0 && !markets.some((m) => m.failure))) return <Whole state={state} onInstall={onInstall} canInstall={canInstall} />

  const toggle = (id: string): void =>
    setOpened((o) => {
      const next = new Set(o)
      if (!next.delete(id)) next.add(id)
      return next
    })
  const needle = q.trim().toLowerCase()
  const groups = markets.map((m) => ({ ...m, plugins: m.plugins.filter((p) => matches(p, needle)) })).filter((m) => m.plugins.length > 0 || (m.failure && !needle))
  const canTrust = state.roster.capabilities.hookTrust

  return (
    <>
      <div className="plg-tools">
        {all.length > FILTER_PAST && (
          <FilterField icon placeholder={t('settings.plugins.filter')} aria-label={t('settings.plugins.filter')} value={q} onChange={(e) => setQ(e.target.value)} onClear={() => setQ('')} />
        )}
        {canInstall && (
          <Button small onClick={onInstall}>
            {t('settings.plugins.installButton')}
          </Button>
        )}
      </div>
      <p className="plg-reach">{t('settings.plugins.reach')}</p>
      {groups.length === 0 && <p className="plg-none">{t('settings.plugins.noMatch', { q })}</p>}
      {groups.map((m) => (
        <section key={m.name}>
          <div className="plg-grp-h">
            <b>{m.name}</b>
            {!m.failure && <span className="n">{m.plugins.length}</span>}
          </div>
          {m.failure && (
            <div className="plg-whole">
              <b>{t('settings.plugins.marketFailed', { name: m.name })}</b>
              <code>{m.failure}</code>
              <Button small onClick={state.read}>
                {t('settings.tryAgain')}
              </Button>
            </div>
          )}
          {m.plugins.map((p) => (
            <PluginRow
              key={p.id}
              p={p}
              opened={opened.has(p.id)}
              onOpen={() => toggle(p.id)}
              changed={changedSinceOpen(changes[pluginKey(engine, p.id)])}
              marked={marked === p.id}
              error={state.rowError[p.id]}
              acts={{
                setEnabled: (on) => state.setEnabled(p, on),
                uninstall: () => onUninstall(p),
                ...(canTrust ? { trust: () => onTrust(p) } : {}),
                ...(onOpenServer ? { openServer: (server: string) => onOpenServer(p, server) } : {})
              }}
            />
          ))}
        </section>
      ))}
    </>
  )
}
