// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { existsSync, mkdirSync } from 'fs'
import { homedir } from 'os'
import { dirname, join } from 'path'
import type { ClaudeRule, RuleFile, RuleVerdict } from '@shared/protocol'
import type { ClaudeRulesService, RuleSource } from '../ports'
import { atomicWriteSync } from '../platform/atomic-write'
import { editLocalSettings, editSettingsFile, type LocalSettings } from './local-settings'

const VERDICTS: readonly RuleVerdict[] = ['allow', 'ask', 'deny']

const FILE_OF: Record<string, RuleFile | undefined> = { user: 'user', project: 'project', local: 'local', managed: 'managed' }

export function rulesOf(sources: readonly RuleSource[]): ClaudeRule[] {
  return sources.flatMap((s) => {
    const file = FILE_OF[s.source]
    return file ? VERDICTS.flatMap((verdict) => s[verdict].map((rule) => ({ verdict, rule, file }))) : []
  })
}

const asRecord = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {})

function editList(settings: LocalSettings, verdict: RuleVerdict, change: (list: unknown[]) => unknown[]): void {
  const permissions = asRecord(settings.permissions)
  const list = Array.isArray(permissions[verdict]) ? (permissions[verdict] as unknown[]) : []
  const next = change(list)
  if (next !== list) settings.permissions = { ...permissions, [verdict]: next }
}

export const addRuleTo = (settings: LocalSettings, verdict: RuleVerdict, rule: string): void =>
  editList(settings, verdict, (list) => (list.includes(rule) ? list : [...list, rule]))

export const dropRuleFrom = (settings: LocalSettings, verdict: RuleVerdict, rule: string): void =>
  editList(settings, verdict, (list) => (list.includes(rule) ? list.filter((x) => x !== rule) : list))

export function claudeRulesPort(deps: {
  sources: (cwd: string, withProject: boolean) => Promise<RuleSource[]>
  claudeDir: string
}): ClaudeRulesService {
  const userFile = join(deps.claudeDir, 'settings.json')
  const fileOf = (projectPath: string | null, file: RuleFile): string => {
    if (file === 'user') return userFile
    if (file === 'managed' || !projectPath) throw new Error(`a ${file} rule isn't ShanFlow's to change`)
    return join(projectPath, '.claude', file === 'local' ? 'settings.local.json' : 'settings.json')
  }
  return {
    read: async (projectPath) => rulesOf(await deps.sources(projectPath ?? homedir(), projectPath !== null)),
    add: (projectPath, verdict, rule) => editLocalSettings(projectPath, (s) => addRuleTo(s, verdict, rule.trim())),
    remove: (projectPath, { file, verdict, rule }) => void editSettingsFile(fileOf(projectPath, file), (s) => dropRuleFrom(s, verdict, rule)),
    userFile: () => {
      if (!existsSync(userFile)) {
        mkdirSync(dirname(userFile), { recursive: true })
        atomicWriteSync(userFile, '{}\n')
      }
      return userFile
    }
  }
}
