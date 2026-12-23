// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, useState } from 'react'
import type { PermissionRuleInfo, Project } from '@shared/protocol'
import { trace } from '../lib/trace'
import { PermTabs } from './perm/PermTabs'
import { ProjectModeBox } from './perm/ModeBox'
import { SitesGroup } from './perm/SitesGroup'
import { ProjectClaude } from './perm/ClaudeTab'
import { AgyNote, ProjectCodex } from './perm/CodexTab'
import { useClaudeRules } from './perm/useClaudeRules'

const api = window.api
const log = trace('settings')

function useOldRules(projectId: string): [PermissionRuleInfo[], (toolName: string) => void] {
  const [rules, setRules] = useState<PermissionRuleInfo[]>([])
  const shownProject = useRef(projectId)
  useEffect(() => {
    shownProject.current = projectId
    let cancelled = false
    api.listPermissionRules(projectId).then((r) => {
      if (!cancelled) setRules(r)
    })
    return () => {
      cancelled = true
    }
  }, [projectId])
  const remove = (toolName: string): void => {
    log('removePermissionRule', { projectId, toolName })
    const pid = projectId
    api.removePermissionRule(pid, toolName).then((r) => {
      if (shownProject.current === pid) setRules(r)
    })
  }
  return [rules, remove]
}

export function ProjectPermissionsPanel({ project }: { project: Project }) {
  const rules = useClaudeRules(project.id)
  const [old, removeOld] = useOldRules(project.id)
  const own = rules.rules?.filter((r) => r.file === 'project' || r.file === 'local').length
  return (
    <>
      <ProjectModeBox project={project} />
      <SitesGroup project={project} />
      <PermTabs claude={own === undefined ? undefined : own + old.length}>
        {(engine) =>
          engine === 'claude' ? (
            <ProjectClaude project={project} state={rules} old={old} onRemoveOld={removeOld} />
          ) : engine === 'codex' ? (
            <ProjectCodex project={project} />
          ) : (
            <AgyNote />
          )
        }
      </PermTabs>
    </>
  )
}
