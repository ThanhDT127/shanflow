// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState, type ReactNode } from 'react'
import type { AgentEngine, ExternalEngine, PluginRoster, Project, SkillDoctorFacts } from '@shared/protocol'
import { getT, useT } from '../../../i18n'
import { richT } from '../../../i18n/rich'
import { useStore } from '../../../store'
import type { SkillInfo } from '../../../store/types'
import { doctorLine, fromPalette, isSkillOn, migrationPatch, pluginSkills, skillUse, skillsOffPatch, switchSkills, tierOff } from '../../../store/skills'
import { rosterOf } from '../../../store/slices/plugins'
import { usePluginRead } from '../../plugins/usePluginRoster'
import { useSkillSwitches } from '../../composer/useSkillSwitches'
import { Facts } from '../../lib/FactDot'
import { useExtEngine } from './ExtFrame'
import { LinkButton, appEngineGroups, group, plainHeading, plainRow, pluginGroup, projectEngineGroups } from './skill-groups'
import { useCodexProjectTab } from './codexProjectSkills'
import type { SkillGroup, SkillRow, SkillTab } from './skill-model'

export type SkillTabs = Record<AgentEngine, SkillTab>

const CLAUDE_SCOPES = [
  ['project', 'settings.ext.skills.group.project', '.claude/skills'],
  ['user', 'settings.ext.skills.group.personal', '~/.claude/skills']
] as const

const pluginId = (roster: PluginRoster | undefined) => (name: string): string =>
  (roster?.marketplaces ?? []).flatMap((m) => m.plugins).find((p) => p.name === name)?.id ?? name

function claudeGroups(
  list: SkillInfo[],
  row: (s: SkillInfo) => SkillRow,
  roster: PluginRoster | undefined,
  right?: (rows: SkillRow[]) => ReactNode
): SkillGroup[] {
  const t = getT()
  const own = CLAUDE_SCOPES.flatMap(([scope, key, tip]) => {
    const rows = list.filter((s) => s.scope === scope).map(row)
    return group({ key: scope, heading: plainHeading(t(key), tip), title: t(key), rows, right: right?.(rows) })
  })
  const names = [...new Set(list.flatMap((s) => (s.plugin ? [s.plugin] : [])))]
  return [
    ...own,
    ...names.flatMap((name) => {
      const rows = list.filter((s) => s.plugin === name).map(row)
      return pluginGroup('claude', pluginId(roster)(name), rows, right?.(rows))
    })
  ]
}

function useAppClaude(project: Project | undefined, active: boolean): SkillTab {
  const t = useT()
  const openSettings = useStore((s) => s.openSettings)
  const read = usePluginRead('claude', project?.id, active)
  const roster = rosterOf(read)
  const [user, setUser] = useState<SkillInfo[] | null>(null)
  useEffect(() => {
    if (active) void window.api.listUserSkills().then((items) => setUser(fromPalette(items)))
  }, [active])
  const list = [...(user ?? []), ...pluginSkills(roster)]
  const words = t('settings.ext.skills.projectSkills')
  const link = project ? <LinkButton onClick={() => openSettings('skillsproj', 'claude')}>{words}</LinkButton> : words
  return {
    total: user && (!project || read !== undefined) ? list.length : undefined,
    note: richT(t, 'settings.ext.skills.note.appClaude', { link }),
    groups: claudeGroups(list, (s) => ({ key: s.name, name: s.name, description: s.description }), roster)
  }
}

function useSkillDoctor(projectId: string, active: boolean): SkillDoctorFacts | null {
  const sessionId = useStore((s) => (s.sessions.find((x) => x.id === s.activeId)?.projectId === projectId ? s.activeId : null))
  const [doctor, setDoctor] = useState<SkillDoctorFacts | null>(null)
  useEffect(() => {
    if (!active) return
    let live = true
    void window.api.readSkillDoctor(sessionId).then((d) => live && setDoctor(d))
    return () => {
      live = false
    }
  }, [sessionId, active])
  return doctor
}

function useProjectClaude(project: Project, active: boolean): SkillTab {
  const t = useT()
  const onDisk = useStore((s) => s.skills[project.id])
  const loadSkills = useStore((s) => s.loadSkills)
  const setProjectSetting = useStore((s) => s.setProjectSetting)
  const read = usePluginRead('claude', project.id, active)
  const roster = rosterOf(read)
  const doctor = useSkillDoctor(project.id, active)
  const list = [...(onDisk ?? []), ...pluginSkills(roster)]
  const found = list.map((s) => s.name)
  const ready = active && !!onDisk && roster !== undefined

  useEffect(() => {
    if (active && !onDisk) void loadSkills(project.id)
  }, [active, project.id, onDisk, loadSkills])
  useEffect(() => {
    const patch = ready && migrationPatch(project.settings, found)
    if (patch) setProjectSetting(project.id, patch)
  }, [ready, project.id, project.settings])

  const off = tierOff(project.settings, found) ?? []
  const write = (next: string[]): void => setProjectSetting(project.id, skillsOffPatch(next.length ? next : null))
  const row = (s: SkillInfo): SkillRow => {
    const use = doctor ? skillUse(doctor.usage, s.name) : undefined
    const tokens = doctor?.listingTokens?.[s.name]
    return {
      key: s.name,
      name: s.name,
      description: s.description,
      on: isSkillOn(s.name, off),
      toggle: (on) => write(switchSkills(off, [s.name], on)),
      state: doctor && <Facts text={doctorLine(use, undefined)} />,
      tip: tokens === undefined ? undefined : doctorLine(use, tokens)
    }
  }
  const right = (rows: SkillRow[]): ReactNode => {
    const allOn = rows.every((r) => r.on)
    return (
      <LinkButton onClick={() => write(switchSkills(off, rows.map((r) => r.key), !allOn))}>
        {t(allOn ? 'settings.ext.skills.turnAllOff' : 'settings.ext.skills.turnAllOn')}
      </LinkButton>
    )
  }
  return {
    total: onDisk ? list.length : undefined,
    note: t('settings.ext.skills.note.projectClaude'),
    groups: claudeGroups(list, row, roster, right)
  }
}

function useTabInView(active: boolean): (engine: AgentEngine) => boolean {
  const current = useExtEngine()
  return (engine) => active && engine === current
}

function useEngineList(engine: ExternalEngine, project: Project | undefined, active: boolean) {
  const projectId = project?.id
  return useSkillSwitches({
    key: `${engine}:${projectId ?? 'app'}`,
    open: active,
    read: () => (projectId ? window.api.engineSkills({ engine, projectId }) : window.api.appEngineSkills(engine)),
    write: (path, on) => (projectId ? window.api.setEngineSkillEnabled({ engine, projectId }, path, on) : window.api.setAppEngineSkillEnabled(engine, path, on))
  })
}

export function useAppSkills(project: Project | undefined, active: boolean): SkillTabs {
  const t = useT()
  const openPlugins = useStore((s) => s.openPlugins)
  const on = useTabInView(active)
  const claude = useAppClaude(project, on('claude'))
  const codex = useEngineList('codex', undefined, on('codex'))
  const agy = useEngineList('antigravity', undefined, on('antigravity'))
  const codexList = (codex.skills ?? []).filter((s) => s.scope !== 'repo')
  const agyList = (agy.skills ?? []).filter((s) => s.plugin || s.scope === 'user')
  const plugins = <LinkButton onClick={() => openPlugins({ engine: 'antigravity' })}>{t('settings.ext.skills.plugins')}</LinkButton>
  return {
    claude,
    codex: { total: codex.skills ? codexList.length : undefined, note: t('settings.ext.skills.note.appCodex'), groups: appEngineGroups('codex', codexList, codex) },
    antigravity: {
      total: agy.skills ? agyList.length : undefined,
      note: richT(t, 'settings.ext.skills.note.appAgy', { link: plugins }),
      groups: appEngineGroups('antigravity', agyList, agy)
    }
  }
}

export function useProjectSkills(project: Project, active: boolean): SkillTabs {
  const t = useT()
  const on = useTabInView(active)
  const claude = useProjectClaude(project, on('claude'))
  const codex = useEngineList('codex', project, on('codex'))
  const agy = useEngineList('antigravity', project, on('antigravity'))
  const every = t('settings.ext.skills.everyProject')
  return {
    claude,
    codex: useCodexProjectTab(project, codex.skills),
    antigravity: {
      total: agy.skills?.length,
      note: null,
      groups: projectEngineGroups('antigravity', agy.skills ?? [], plainRow, (_rows, own) => (own ? undefined : every))
    }
  }
}
