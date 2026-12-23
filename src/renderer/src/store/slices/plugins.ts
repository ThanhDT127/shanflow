// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEngine, PluginRoster } from '@shared/protocol'
import type { EventHandlers, Slice } from './kit'

export interface PluginsTarget {
  engine: AgentEngine
  sessionId?: string
  focus?: string
}

export type PluginChange = { was: boolean; now: boolean } | { fresh: true }

export type PluginRead = PluginRoster | { failed: string }

export interface PluginsSlice {
  pluginsFocus: string | null
  pluginChanges: Record<string, PluginChange>
  pluginReads: Record<string, PluginRead>
  pluginsAtStart: Record<string, number>
  openPlugins(target: PluginsTarget): void
  setPluginsFocus(focus: string | null): void
  notePluginChange(engine: AgentEngine, id: string, change: PluginChange): void
  notePluginRead(engine: AgentEngine, projectId: string, read: PluginRead): void
}

export const pluginKey = (engine: AgentEngine, id: string): string => `${engine}:${id}`

export const createPluginsSlice: Slice<PluginsSlice> = (set, get) => ({
  pluginsFocus: null,
  pluginChanges: {},
  pluginReads: {},
  pluginsAtStart: {},
  openPlugins: ({ engine, sessionId, focus }) => {
    const s = get()
    const own = s.sessions.find((x) => x.id === sessionId)?.projectId
    const project = own ?? s.selectedProjectId
    s.openSettings(project ? 'pluginsproj' : 'pluginsapp', engine, own)
    set({ pluginsFocus: focus ?? null })
  },
  setPluginsFocus: (pluginsFocus) => set({ pluginsFocus }),
  notePluginChange: (engine, id, change) =>
    set((s) => {
      const key = pluginKey(engine, id)
      const held = s.pluginChanges[key]
      if (held && 'fresh' in held) return {}
      const next = held && 'was' in change ? { was: held.was, now: change.now } : change
      return { pluginChanges: { ...s.pluginChanges, [key]: next } }
    }),
  notePluginRead: (engine, projectId, read) => set((s) => ({ pluginReads: { ...s.pluginReads, [pluginKey(engine, projectId)]: read } }))
})

export const pluginsEvents: EventHandlers<'session.plugins'> = {
  'session.plugins': (set, _get, e) => set((s) => ({ pluginsAtStart: { ...s.pluginsAtStart, [e.sessionId]: e.on } }))
}

export const changedSinceOpen = (change: PluginChange | undefined): boolean => !!change && ('fresh' in change || change.was !== change.now)

export const rosterOf = (read: PluginRead | undefined): PluginRoster | undefined => (read && 'marketplaces' in read ? read : undefined)

export const pluginsOn = (roster: PluginRoster): number => roster.marketplaces.reduce((n, m) => n + m.plugins.filter((p) => p.enabled).length, 0)
