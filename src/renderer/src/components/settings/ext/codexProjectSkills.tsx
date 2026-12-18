// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import type { EngineSkill, Project } from '@shared/protocol'
import { codexSkillOn } from '@shared/codex'
import { useT } from '../../../i18n'
import { useStore } from '../../../store'
import { switchSkills } from '../../../store/skills'
import type { SkillRow, SkillTab } from './skill-model'
import { LinkButton, plainRow, projectEngineGroups } from './skill-groups'

export function useCodexProjectTab(project: Project, skills: EngineSkill[] | null): SkillTab {
  const t = useT()
  const setProjectSetting = useStore((s) => s.setProjectSetting)
  const off = project.settings?.codexSkillsOff ?? []
  const write = (paths: string[], on: boolean): void => {
    const next = switchSkills(off, paths, on)
    setProjectSetting(project.id, { codexSkillsOff: next.length ? next : null })
  }
  const switchTip = t('settings.ext.skills.codexSwitchTip')
  const row = (s: EngineSkill): SkillRow =>
    s.enabled
      ? { ...plainRow(s), on: codexSkillOn(s, off), toggle: (on) => write([s.path], on), switchTip }
      : { ...plainRow(s), on: false, state: t('settings.off') }
  const right = (rows: SkillRow[]): ReactNode => {
    const switchable = rows.filter((r) => r.toggle)
    if (switchable.length < 2) return undefined
    const allOn = switchable.every((r) => r.on)
    return (
      <LinkButton onClick={() => write(switchable.map((r) => r.key), !allOn)}>
        {t(allOn ? 'settings.ext.skills.turnAllOff' : 'settings.ext.skills.turnAllOn')}
      </LinkButton>
    )
  }
  return { total: skills?.length, note: null, groups: projectEngineGroups('codex', skills ?? [], row, right) }
}
