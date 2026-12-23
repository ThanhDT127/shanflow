// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { resolveSettings } from '@anthropic-ai/claude-agent-sdk'
import type { RuleSource, SandboxSources, SettingsSourceSlice } from '../ports'

export async function readMcpjsonSettingsSources(cwd: string): Promise<SettingsSourceSlice[]> {
  const { sources } = await resolveSettings({ cwd, settingSources: ['user', 'project', 'local'] })
  return sources.map(({ source, settings, path }) => ({
    source,
    ...(path ? { path } : {}),
    ...(settings.enableAllProjectMcpServers ? { enableAll: true } : {}),
    ...(settings.enabledMcpjsonServers ? { enabled: settings.enabledMcpjsonServers } : {}),
    ...(settings.disabledMcpjsonServers ? { disabled: settings.disabledMcpjsonServers } : {})
  }))
}

const PINNABLE = ['enabled', 'autoAllowBashIfSandboxed', 'allowUnsandboxedCommands'] as const

export async function readSandboxSources(cwd: string): Promise<SandboxSources> {
  const { effective, sources } = await resolveSettings({ cwd, settingSources: ['user', 'project', 'local'] })
  const pinned = sources.some(
    ({ source, settings }) => (source === 'managed' || source === 'flag') && PINNABLE.some((k) => settings.sandbox?.[k] !== undefined)
  )
  return { effective: effective.sandbox, pinned }
}

export async function readRuleSources(cwd: string, withProject: boolean): Promise<RuleSource[]> {
  const { sources } = await resolveSettings({ cwd, settingSources: withProject ? ['user', 'project', 'local'] : ['user'] })
  return sources.map(({ source, settings: { permissions: p } }) => ({ source, allow: p?.allow ?? [], ask: p?.ask ?? [], deny: p?.deny ?? [] }))
}
