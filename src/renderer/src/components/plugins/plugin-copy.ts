// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { MessageKey } from '@shared/i18n'
import type { PluginPart, PluginPartKind, PluginView } from '@shared/protocol'
import { getT } from '../../i18n'
import { textRecord } from '../../i18n/lazy'

const NOUN: Record<PluginPartKind, MessageKey> = {
  skills: 'settings.plugins.noun.skills',
  mcpServers: 'settings.plugins.noun.mcpServers',
  hooks: 'settings.plugins.noun.hooks',
  apps: 'settings.plugins.noun.apps',
  agents: 'settings.plugins.noun.agents',
  scheduledTasks: 'settings.plugins.noun.scheduledTasks',
  appTemplates: 'settings.plugins.noun.appTemplates',
  lspServers: 'settings.plugins.noun.lspServers',
  outputStyles: 'settings.plugins.noun.outputStyles'
}

const ORDER: PluginPartKind[] = ['skills', 'mcpServers', 'hooks', 'apps', 'agents', 'scheduledTasks', 'appTemplates', 'lspServers', 'outputStyles']

export const ALSO: ReadonlySet<PluginPartKind> = new Set(['scheduledTasks', 'appTemplates', 'lspServers', 'outputStyles'])

export const DETAIL_LABEL = textRecord({
  skills: 'settings.plugins.detail.skills',
  mcpServers: 'settings.plugins.detail.mcpServers',
  hooks: 'settings.plugins.detail.hooks',
  apps: 'settings.plugins.detail.apps',
  agents: 'settings.plugins.detail.agents'
})

export const plural = (n: number, kind: PluginPartKind): string => getT()(NOUN[kind], { count: n })

export function countsOf(parts: PluginPart[]): Array<{ kind: PluginPartKind; n: number }> {
  return ORDER.map((kind) => ({ kind, n: parts.filter((p) => p.kind === kind).length })).filter((c) => c.n > 0)
}

const held = (p: Pick<PluginView, 'hooks'>): boolean => p.hooks === 'untrusted' || p.hooks === 'changed'

export function bringsLine(p: Pick<PluginView, 'parts' | 'hooks'>): string {
  return countsOf(p.parts)
    .map(({ kind, n }) => (kind === 'hooks' && held(p) ? getT()('settings.plugins.hooksNotRunning', { count: n }) : plural(n, kind)))
    .join(' · ')
}

export function bringsSentence(parts: PluginPart[]): string {
  const said = countsOf(parts).map(({ kind, n }) => plural(n, kind))
  return said.length > 1 ? getT()('settings.plugins.and', { list: said.slice(0, -1).join(', '), last: said.at(-1) ?? '' }) : (said[0] ?? '')
}

export const heldHooksNote = (changedSinceTrusted: boolean): string =>
  getT()(changedSinceTrusted ? 'settings.plugins.hooksChanged' : 'settings.plugins.hooksHeld')

export function matches(p: PluginView, needle: string): boolean {
  if (!needle) return true
  return [p.name, p.title ?? '', p.marketplace, ...p.parts.map((x) => x.name)].some((s) => s.toLowerCase().includes(needle))
}
