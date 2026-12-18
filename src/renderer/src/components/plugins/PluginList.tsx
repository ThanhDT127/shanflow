// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { AgentEngine, PluginMarketplace, PluginView } from '@shared/protocol'
import { useT } from '../../i18n'
import { richT } from '../../i18n/rich'
import { useStore } from '../../store'
import { Button } from '../controls'
import { ExtItem } from '../settings/ext/ExtItem'
import { ExtEmpty, ExtGroup, ExtNote, ExtToolbar } from '../settings/ext/ExtParts'
import { matches } from './plugin-copy'
import { PluginRow } from './PluginRow'
import type { PluginRosterState } from './usePluginRoster'

export interface PluginListProps {
  engine: AgentEngine
  state: PluginRosterState
  scoped: boolean
  onInstall(): void
  onUninstall(p: PluginView): void
  onTrust(p: PluginView): void
  onOpenServer?: ((p: PluginView, server: string) => void) | undefined
}

const focused = (all: PluginView[], focus: string | null): PluginView | undefined =>
  focus === null ? undefined : (all.find((p) => p.id === focus) ?? all.find((p) => p.name === focus || focus.startsWith(`${p.name}@`)))

function Whole({ state }: Pick<PluginListProps, 'state'>) {
  const t = useT()
  if (state.failed !== null)
    return (
      <ExtEmpty title={t('settings.plugins.loadFailed')}>
        <code>{state.failed}</code>
        <Button small onClick={state.read}>
          {t('settings.tryAgain')}
        </Button>
      </ExtEmpty>
    )
  return <ExtEmpty title={t(state.roster ? 'settings.plugins.noneInstalled' : 'settings.plugins.reading')} />
}

export function PluginList({ engine, state, scoped, onInstall, onUninstall, onTrust, onOpenServer }: PluginListProps) {
  const focus = useStore((s) => s.pluginsFocus)
  const setFocus = useStore((s) => s.setPluginsFocus)
  const t = useT()
  const [q, setQ] = useState('')
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const [marked, setMarked] = useState<string | undefined>()
  const catalog = state.roster?.capabilities.catalog !== false
  const byMarketplace = state.roster?.capabilities.byMarketplace !== false
  const all = state.roster?.marketplaces.flatMap((m) => m.plugins) ?? []

  useEffect(() => {
    const hit = focused(all, focus)
    if (!hit) return
    setFocus(null)
    setOpened((o) => new Set(o).add(hit.id))
    setMarked(hit.id)
    requestAnimationFrame(() => document.querySelector(`.sx-plg[data-id="${CSS.escape(hit.id)}"]`)?.scrollIntoView({ block: 'center' }))
  }, [state.roster, focus])
  useEffect(() => {
    if (!marked) return
    const t = setTimeout(() => setMarked(undefined), 1800)
    return () => clearTimeout(t)
  }, [marked])

  const toggle = (id: string): void =>
    setOpened((o) => {
      const next = new Set(o)
      if (!next.delete(id)) next.add(id)
      return next
    })
  const needle = q.trim().toLowerCase()
  const markets: Array<PluginMarketplace<PluginView>> = byMarketplace
    ? (state.roster?.marketplaces ?? [])
    : [{ name: t('settings.plugins.installedGroup'), plugins: all }]
  const groups = markets.map((m) => ({ ...m, plugins: m.plugins.filter((p) => matches(p, needle)) })).filter((m) => m.plugins.length > 0 || (m.failure && !needle))
  const listed = !!state.roster && (all.length > 0 || markets.some((m) => m.failure))
  const canTrust = !!state.roster?.capabilities.hookTrust

  return (
    <>
      <ExtToolbar filter={q} onFilter={setQ} placeholder={t('settings.ext.filter.plugins')}>
        {catalog && (
          <Button small onClick={onInstall}>
            {t('settings.plugins.installButton')}
          </Button>
        )}
      </ExtToolbar>
      <ExtNote>{catalog ? t('settings.plugins.reachNew') : richT(t, 'settings.plugins.agyNote', { cmd: <code>agy plugin install</code> })}</ExtNote>
      {!listed && <Whole state={state} />}
      {listed && groups.length === 0 && <ExtEmpty title={t('settings.plugins.noMatch', { q })} />}
      {listed &&
        groups.map((m) => (
          <ExtGroup
            key={m.name}
            heading={<b>{m.title ?? m.name}</b>}
            count={m.failure ? undefined : m.plugins.length}
            right={byMarketplace ? t('settings.plugins.marketplaceWord') : undefined}
          >
            {m.failure && (
              <ExtItem name={t('settings.plugins.marketFailed', { name: m.name })} detail={<code>{m.failure}</code>} detailTone="err">
                <Button small onClick={state.read}>
                  {t('settings.tryAgain')}
                </Button>
              </ExtItem>
            )}
            {m.plugins.map((p) => (
              <PluginRow
                key={p.id}
                p={p}
                opened={opened.has(p.id)}
                onOpen={() => toggle(p.id)}
                marked={marked === p.id}
                scopeTag={scoped}
                error={state.rowError[p.id]}
                acts={{
                  setEnabled: (on) => state.setEnabled(p, on),
                  uninstall: () => onUninstall(p),
                  ...(canTrust ? { trust: () => onTrust(p) } : {}),
                  ...(onOpenServer ? { openServer: (server: string) => onOpenServer(p, server) } : {})
                }}
              />
            ))}
          </ExtGroup>
        ))}
    </>
  )
}
