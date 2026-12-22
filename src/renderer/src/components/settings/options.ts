// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { MessageKey } from '@shared/i18n'
import { PHONE_AVAILABLE, type PermissionMode, type ThemePref, type ThinkingMode } from '@shared/protocol'
import { getT } from '../../i18n'
import type { SettingsTab } from '../../store/types'
import { opt, textRecord } from '../../i18n/lazy'

export const THEMES: { value: ThemePref; label: string }[] = [
  opt('dark', 'settings.theme.ink'),
  opt('light', 'settings.theme.paper'),
  opt('system', 'settings.theme.system')
]

export const MODE_OPTIONS: { value: PermissionMode; label: string }[] = [
  opt('default', 'settings.mode.default'),
  opt('acceptEdits', 'settings.mode.acceptEdits'),
  opt('plan', 'settings.mode.plan'),
  opt('auto', 'settings.mode.auto'),
  opt('bypass', 'settings.mode.bypass')
]

export const EFFORT_OPTIONS: { value: ThinkingMode; label: string }[] = [
  opt('low', 'settings.effort.low'),
  opt('medium', 'settings.effort.medium'),
  opt('high', 'settings.effort.high'),
  opt('extra', 'settings.effort.extra')
]

const RUN_SCOPED_LABEL: Partial<Record<ThinkingMode, MessageKey>> = { max: 'settings.effort.max', ultra: 'settings.effort.ultra' }

export const modeLabel = (m: PermissionMode): string =>
  MODE_OPTIONS.find((o) => o.value === m)?.label ?? m
export const effortLabel = (t: ThinkingMode): string => {
  const runScoped = RUN_SCOPED_LABEL[t]
  return EFFORT_OPTIONS.find((o) => o.value === t)?.label ?? (runScoped ? getT()(runScoped) : t)
}

const TAB_KEY: Record<SettingsTab, MessageKey> = {
  general: 'settings.tab.general',
  engines: 'settings.tab.engines',
  claude: 'settings.tab.claude',
  codex: 'settings.tab.codex',
  antigravity: 'settings.tab.antigravity',
  permissions: 'settings.tab.permissions',
  phone: 'settings.tab.phone',
  skillsapp: 'settings.tab.skills',
  mcpapp: 'settings.tab.mcp',
  pluginsapp: 'settings.tab.plugins',
  hooksapp: 'settings.tab.hooks',
  connapp: 'settings.tab.connectors',
  browserapp: 'settings.tab.browser',
  shortcuts: 'settings.tab.shortcuts',
  privacy: 'settings.tab.privacy',
  project: 'settings.tab.general',
  projpermissions: 'settings.tab.permissions',
  projinstructions: 'settings.tab.instructions',
  skillsproj: 'settings.tab.skills',
  mcpproj: 'settings.tab.mcp',
  pluginsproj: 'settings.tab.plugins',
  hooksproj: 'settings.tab.hooks',
  browserproj: 'settings.tab.browser',
  boardproj: 'settings.tab.board',
  archivedproj: 'settings.tab.archived'
}

export const TAB_TITLE = textRecord(TAB_KEY)

export const APP_TABS: SettingsTab[] = ([
  'general',
  'privacy',
  'engines',
  'claude',
  'codex',
  'antigravity',
  'permissions',
  'phone',
  'skillsapp',
  'mcpapp',
  'pluginsapp',
  'hooksapp',
  'connapp',
  'browserapp',
  'shortcuts'
] as SettingsTab[]).filter((t) => t !== 'phone' || PHONE_AVAILABLE)
export const PROJECT_TABS: SettingsTab[] = [
  'project',
  'projpermissions',
  'projinstructions',
  'skillsproj',
  'mcpproj',
  'pluginsproj',
  'hooksproj',
  'browserproj',
  'boardproj',
  'archivedproj'
]

export const EXT_TABS: ReadonlySet<SettingsTab> = new Set([
  'skillsapp',
  'mcpapp',
  'pluginsapp',
  'hooksapp',
  'connapp',
  'skillsproj',
  'mcpproj',
  'pluginsproj',
  'hooksproj'
])

/** /sandbox: main won't write through a link or over a settings file that doesn't parse. */
