// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState, type ReactNode } from 'react'
import type { ClaudeRule, PermissionRuleInfo, Project, RuleFile } from '@shared/protocol'
import { useT } from '../../../i18n'
import { useStore } from '../../../store'
import { Button } from '../../controls'
import { ExtEmpty, ExtGroup, ExtNote, ExtToolbar } from '../ext/ExtParts'
import { LinkButton } from '../ext/skill-groups'
import { SandboxRows } from '../SandboxRows'
import { AddRule } from './AddRule'
import { RemoveRuleSheet, RuleRow, QuietRow, ruleMatches } from './RuleRow'
import type { ClaudeRules } from './useClaudeRules'

const api = window.api

const USER_FILE = '~/.claude/settings.json'

const ruleKey = (r: ClaudeRule): string => `${r.file}:${r.verdict}:${r.rule}`

function FileGroup({ heading, right, rules, filter, row }: {
  heading: string
  right: ReactNode
  rules: readonly ClaudeRule[]
  filter: string
  row: (r: ClaudeRule) => ReactNode
}) {
  const shown = rules.filter((r) => ruleMatches(filter, r.verdict, r.rule))
  if (shown.length === 0) return null
  return (
    <ExtGroup heading={<b>{heading}</b>} count={rules.length} right={right}>
      {shown.map(row)}
    </ExtGroup>
  )
}

const inFile = (rules: readonly ClaudeRule[] | undefined, file: RuleFile): ClaudeRule[] => (rules ?? []).filter((r) => r.file === file)

function NoRules({ any, filter }: { any: boolean; filter: string }) {
  const t = useT()
  const q = filter.trim()
  if (q && !any) return <ExtEmpty title={t('settings.perm.noMatch', { q })} />
  return any ? null : <ExtEmpty title={t('settings.perm.noRules')} />
}

export function AppClaude({ state }: { state: ClaudeRules }) {
  const t = useT()
  const [filter, setFilter] = useState('')
  const [ask, setAsk] = useState<ClaudeRule | null>(null)
  const user = inFile(state.rules, 'user')
  const managed = inFile(state.rules, 'managed')
  const any = [...user, ...managed].some((r) => ruleMatches(filter, r.verdict, r.rule))
  return (
    <>
      <ExtToolbar filter={filter} onFilter={setFilter} placeholder={t('settings.perm.filter')}>
        <Button small onClick={() => void api.openClaudeSettings()}>
          {t('settings.perm.openSettings')}
        </Button>
      </ExtToolbar>
      <ExtNote>{t('settings.perm.appNote')}</ExtNote>
      <FileGroup heading={USER_FILE} right={t('settings.perm.file.user')} rules={user} filter={filter} row={(r) => (
        <RuleRow key={ruleKey(r)} verdict={r.verdict} rule={r.rule} removeLabel={t('settings.ext.menu.remove')} onRemove={() => setAsk(r)} />
      )} />
      <FileGroup heading={t('settings.ext.group.managed')} right={t('settings.perm.file.managed')} rules={managed} filter={filter} row={(r) => (
        <RuleRow key={ruleKey(r)} verdict={r.verdict} rule={r.rule} locked />
      )} />
      {state.rules && <NoRules any={any} filter={filter} />}
      {ask && <RemoveRuleSheet rule={ask} onRemove={() => state.remove(ask)} onClose={() => setAsk(null)} />}
    </>
  )
}

export function ProjectClaude({ project, state, old, onRemoveOld }: {
  project: Project
  state: ClaudeRules
  old: readonly PermissionRuleInfo[]
  onRemoveOld: (toolName: string) => void
}) {
  const t = useT()
  const openSettings = useStore((s) => s.openSettings)
  const [filter, setFilter] = useState('')
  const [adding, setAdding] = useState(false)
  const [ask, setAsk] = useState<ClaudeRule | null>(null)
  const shared = inFile(state.rules, 'project')
  const local = inFile(state.rules, 'local')
  const user = inFile(state.rules, 'user')
  const oldShown = old.filter((r) => ruleMatches(filter, r.decision, r.toolName))
  const any = oldShown.length > 0 || [...shared, ...local].some((r) => ruleMatches(filter, r.verdict, r.rule)) || (!filter.trim() && user.length > 0)
  const remove = (r: ClaudeRule) => (
    <RuleRow key={ruleKey(r)} verdict={r.verdict} rule={r.rule} removeLabel={t(r.file === 'project' ? 'settings.ext.menu.remove' : 'common.remove')}
      onRemove={() => (r.file === 'project' ? setAsk(r) : state.remove(r))} />
  )
  const appLink = <LinkButton onClick={() => openSettings('permissions', 'claude')}>{t('settings.perm.file.appLink')}</LinkButton>
  return (
    <>
      {api.platform !== 'win32' && <SandboxRows projectId={project.id} />}
      <ExtToolbar filter={filter} onFilter={setFilter} placeholder={t('settings.perm.filter')}>
        <Button small onClick={() => setAdding(true)}>
          {t('settings.perm.addRule')}
        </Button>
      </ExtToolbar>
      <ExtNote>{t('settings.perm.projectNote')}</ExtNote>
      {adding && <AddRule onAdd={state.add} onClose={() => setAdding(false)} />}
      <FileGroup heading=".claude/settings.json" right={t('settings.perm.file.project')} rules={shared} filter={filter} row={remove} />
      <FileGroup heading=".claude/settings.local.json" right={t('settings.perm.file.local')} rules={local} filter={filter} row={remove} />
      {!filter.trim() && user.length > 0 && (
        <ExtGroup heading={<b>{USER_FILE}</b>} count={user.length} right={<>{t('settings.perm.file.user')} · {appLink}</>}>
          <QuietRow>{t('settings.perm.file.userCount', { count: user.length })}</QuietRow>
        </ExtGroup>
      )}
      {oldShown.length > 0 && (
        <ExtGroup heading={<b>{t('settings.perm.old.label')}</b>} count={old.length} right={t('settings.perm.old.right')}>
          {oldShown.map((r) => (
            <RuleRow key={`${r.decision}:${r.toolName}`} verdict={r.decision} rule={r.toolName} onRemove={() => onRemoveOld(r.toolName)} />
          ))}
        </ExtGroup>
      )}
      {state.rules && <NoRules any={any} filter={filter} />}
      {ask && <RemoveRuleSheet rule={ask} onRemove={() => state.remove(ask)} onClose={() => setAsk(null)} />}
    </>
  )
}
