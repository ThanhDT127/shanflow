// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { GroupId, Session } from '@shared/protocol'
import { useStore, freeBandName } from '../../store'
import { selectedRows } from '../../store/slices/row-select'
import { trace } from '../lib/trace'
import { getT } from '../../i18n'

const log = trace('sidebar')

export async function moveSessions(sessions: readonly Session[], groupId: GroupId | null): Promise<void> {
  const s = useStore.getState()
  s.setRowSel(null)
  for (const x of sessions) {
    if ((x.groupId ?? null) === groupId) continue
    log('rail-menu', { action: groupId ? 'moveToGroup' : 'ungroup', sessionId: x.id, groupId })
    await s.assignSessionToGroup(x.id, groupId)
  }
}

export async function moveToNewGroup(sessions: readonly Session[]): Promise<void> {
  const t = getT()
  const s = useStore.getState()
  const projectId = sessions[0]!.projectId
  const name = freeBandName(s, projectId, (n) => (n === 1 ? t('chrome.group.new') : t('chrome.group.newN', { n })))
  if (await s.createGroup(projectId, name)) return
  const created = useStore.getState().groups.find((g) => g.projectId === projectId && g.name === name)
  if (!created) return
  await moveSessions(sessions, created.id)
  useStore.getState().setNamingGroup(created.id)
}

export async function archiveSelected(): Promise<void> {
  const s = useStore.getState()
  const rows = selectedRows(s)
  s.setRowSel(null)
  log('rail-menu', { action: 'archiveMany', count: rows.length })
  for (const x of rows) await useStore.getState().archiveSession(x.id)
  useStore.getState().flashHint(getT()('chrome.rowSel.archived', { count: rows.length }), 5000)
}

export async function deleteSessions(sessions: readonly Session[]): Promise<void> {
  useStore.getState().setRowSel(null)
  log('rail-menu', { action: 'deleteMany', count: sessions.length })
  for (const x of sessions) await useStore.getState().deleteSession(x.id)
}
