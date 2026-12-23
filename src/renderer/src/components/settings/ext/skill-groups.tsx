// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import type { AgentEngine, EngineSkill } from '@shared/protocol'
import { getT } from '../../../i18n'
import { useStore } from '../../../store'
import type { SkillSwitches } from '../../composer/useSkillSwitches'
import { homeRelative } from '../general/FolderBox'
import { realPath, shortPlugin, skillFolder, type SkillGroup, type SkillRow } from './skill-model'

const bare = (name: string, short: string): string => (name.startsWith(`${short}:`) ? name.slice(short.length + 1) : name)

function countOf(rows: SkillRow[]): string | number {
  if (!rows.some((r) => r.on !== undefined)) return rows.length
  const on = rows.filter((r) => r.on).length
  const t = getT()
  return on === rows.length ? t('settings.ext.skills.count.all') : on === 0 ? t('settings.ext.skills.count.none') : t('settings.ext.skills.count.some', { on, total: rows.length })
}

export function group(g: Omit<SkillGroup, 'count'>): SkillGroup[] {
  return g.rows.length ? [{ ...g, count: countOf(g.rows) }] : []
}

export const plainHeading = (label: string, tip?: string): ReactNode => <b data-tip={tip}>{label}</b>

export function LinkButton({ tip, onClick, children }: { tip?: string | undefined; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="sx-lnk" data-tip={tip} onClick={onClick}>
      {children}
    </button>
  )
}

export function pluginGroup(engine: AgentEngine, id: string, rows: SkillRow[], right?: ReactNode): SkillGroup[] {
  const short = shortPlugin(id)
  const open = (): void => useStore.getState().openPlugins({ engine, focus: id })
  const heading = (
    <LinkButton tip={getT()('settings.ext.skills.openPlugin', { id })} onClick={open}>
      {short}
    </LinkButton>
  )
  return group({ key: `plugin ${id}`, heading, title: short, rows: rows.map((r) => ({ ...r, name: bare(r.name, short) })), plugin: true, right })
}

export function engineRow(s: EngineSkill, sw: SkillSwitches): SkillRow {
  return {
    key: s.path,
    name: s.name,
    description: s.description,
    tip: realPath(s),
    unsaved: sw.unsaved === s.path,
    ...(s.readOnly ? {} : { on: sw.isOn(s), toggle: () => sw.toggle(s) })
  }
}

const SCOPES = ['user', 'system', 'admin'] as const
const SCOPE_KEY = { user: 'settings.ext.skills.group.personal', system: 'settings.ext.skills.group.builtIn', admin: 'settings.ext.skills.group.admin' } as const

export function appEngineGroups(engine: AgentEngine, list: EngineSkill[], sw: SkillSwitches): SkillGroup[] {
  const t = getT()
  const own = SCOPES.flatMap((scope) => {
    const label = t(SCOPE_KEY[scope])
    return group({ key: scope, heading: plainHeading(label), title: label, rows: list.filter((s) => !s.plugin && s.scope === scope).map((s) => engineRow(s, sw)) })
  })
  const plugins = [...new Set(list.flatMap((s) => (s.plugin ? [s.plugin] : [])))]
  return [...own, ...plugins.flatMap((id) => pluginGroup(engine, id, list.filter((s) => s.plugin === id).map((s) => engineRow(s, sw))))]
}

const foldersOf = (list: EngineSkill[]): string =>
  [...new Set(list.flatMap((s) => (realPath(s) ? [homeRelative(s.path.replace(/([\\/][^\\/]+){2}$/, ''), window.api.homeDir)] : [])))].join(' · ')

export function plainRow(s: EngineSkill): SkillRow {
  return { key: s.path, name: s.name, description: s.description, tip: realPath(s) }
}

export function projectEngineGroups(
  engine: 'codex' | 'antigravity',
  list: EngineSkill[],
  row: (s: EngineSkill) => SkillRow,
  right: (rows: SkillRow[], own: boolean) => ReactNode
): SkillGroup[] {
  const t = getT()
  const own = list.filter((s) => s.scope === 'repo' && !s.plugin)
  const folders = [...new Set(own.map((s) => skillFolder(s.path)))]
  const both = t(engine === 'codex' ? 'settings.ext.skills.agyReads' : 'settings.ext.skills.codexReads')
  const ownGroups = folders.flatMap((f) => {
    const rows = own.filter((s) => skillFolder(s.path) === f).map(row)
    return group({ key: f, heading: plainHeading(f), title: f, rows, right: f === '.agents/skills' ? both : right(rows, true) })
  })
  const inherited = SCOPES.flatMap((scope) => {
    const label = t(SCOPE_KEY[scope])
    const skills = list.filter((s) => !s.plugin && s.scope === scope)
    const rows = skills.map(row)
    return group({ key: scope, heading: plainHeading(label, foldersOf(skills)), title: label, rows, right: right(rows, false) })
  })
  const plugins = [...new Set(list.flatMap((s) => (s.plugin ? [s.plugin] : [])))]
  return [
    ...ownGroups,
    ...inherited,
    ...plugins.flatMap((id) => {
      const rows = list.filter((s) => s.plugin === id).map(row)
      return pluginGroup(engine, id, rows, right(rows, false))
    })
  ]
}
