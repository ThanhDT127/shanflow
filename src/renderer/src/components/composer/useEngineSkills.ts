// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { EngineScope } from '@shared/protocol'
import { capsOf, sessionEngine } from '@shared/engines'
import { codexSkillOn } from '@shared/codex'
import { useStore } from '../../store'
import { useSkillSwitches } from './useSkillSwitches'
import type { NewView } from './useSessionMcp'
import { switchSkills } from '../../store/skills'

const NO_PROJECT_SKILLS_OFF: string[] = []

export function useEngineSkills(open: boolean, newView?: NewView) {
  const sessionId = useStore((s) => s.activeId)
  const sessionOwn = useStore((s) => {
    const session = s.sessions.find((x) => x.id === s.activeId)
    return session && capsOf(sessionEngine(session)).skills === 'engine' ? sessionEngine(session) : undefined
  })
  const engine = newView?.engine ?? sessionOwn
  const scope: EngineScope | undefined = newView ? { engine: newView.engine, projectId: newView.projectId } : sessionOwn && sessionId ? sessionId : undefined
  const key = newView ? `${newView.engine}:${newView.projectId}` : typeof scope === 'string' ? scope : undefined
  const projectId = useStore((s) => newView?.projectId ?? s.sessions.find((x) => x.id === sessionId)?.projectId)
  const projectOff = useStore((s) => s.projects.find((p) => p.id === projectId)?.settings?.codexSkillsOff ?? NO_PROJECT_SKILLS_OFF)
  const setProjectSetting = useStore((s) => s.setProjectSetting)
  const switches = useSkillSwitches({
    key,
    open,
    read: () => window.api.engineSkills(scope!),
    write: (path, on) => {
      if (engine === 'codex' && projectId) {
        const next = switchSkills(projectOff, [path], on)
        setProjectSetting(projectId, { codexSkillsOff: next.length ? next : null })
        return Promise.resolve()
      }
      return window.api.setEngineSkillEnabled(scope!, path, on)
    },
    ...(engine === 'codex' ? { isOn: (skill) => codexSkillOn(skill, projectOff) } : {})
  })
  return { engine, ...switches }
}

export type EngineSkills = ReturnType<typeof useEngineSkills>
