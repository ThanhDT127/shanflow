// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ScheduleView } from '@shared/protocol'
import type { MessageKey } from '@shared/i18n'
import type { Fact } from '../sidebar/FamilySheets'
import { getT } from '../../i18n'

const counted = (count: number, what: MessageKey): Fact | null => (count === 0 ? null : [count, getT()(what, { count })])

export function scheduledTasksIn(schedules: readonly ScheduleView[], projectIds: ReadonlySet<string>): number {
  return schedules.filter((t) => t.target.kind !== 'session' && projectIds.has(t.projectId)).length
}

export function removeBody(projects: number, running: number, tasks = 0): Fact[] {
  const t = getT()
  if (projects === 0) return [t('chrome.facts.noProjects')]
  return [
    counted(projects, 'chrome.facts.projectsLeave'),
    counted(tasks, 'chrome.facts.schedulesEnd'),
    counted(running, 'chrome.facts.sessionsStop'),
    t('chrome.facts.foldersStay', { count: projects })
  ].filter((f) => f !== null)
}

export function removeProjectBody(sessions: number, tasks: number, running: number): Fact[] {
  return [
    counted(sessions, 'chrome.facts.sessionsLeave'),
    counted(tasks, 'chrome.facts.schedulesEnd'),
    counted(running, 'chrome.facts.sessionsStop'),
    getT()('chrome.facts.folderStays')
  ].filter((f) => f !== null)
}
