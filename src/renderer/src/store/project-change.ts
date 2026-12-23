// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { sessionRoot, type ProjectChange, type Session } from '@shared/protocol'
import { scopeForTarget } from '@shared/code-review'
import { trace } from '../components/lib/trace'
import type { StoreGet } from './slices/kit'
import { changesShownAt } from './slices/changes-place'
import { scopeChangesTo } from './slices/code-review-walk'

const log = trace('review')
const api = window.api

function sessionFor(get: StoreGet, projectId: string): Session | undefined {
  const { sessions, activeId } = get()
  const own = sessions.filter((s) => s.projectId === projectId)
  return own.find((s) => s.id === activeId) ?? own.filter((s) => !s.archived).sort((a, b) => b.lastActiveAt - a.lastActiveAt)[0]
}

async function scopeToBranch(get: StoreGet, session: Session, branch: string): Promise<void> {
  const [branches, current] = await Promise.all([
    api.listBranchesAt(`${sessionRoot(session)}/.`).catch(() => []),
    api.gitBranch(session.id).catch(() => null)
  ])
  const base = branches.find((b) => b.isDefault)?.name ?? 'main'
  scopeChangesTo(get, session.id, scopeForTarget({ kind: 'branch', branch, base }, current))
}

export async function showProjectChange(get: StoreGet, projectId: string, change: ProjectChange): Promise<void> {
  const session = sessionFor(get, projectId)
  if (!session) return
  log('projectChange', { sid: session.id, commit: 'commit' in change })
  if (get().activeId !== session.id) await get().openSession(session.id)
  if ('branch' in change) await scopeToBranch(get, session, change.branch)
  get().showSide()
  if (changesShownAt(get()) == null) get().summonTool('changes')
  if ('commit' in change) get().showGitCommit(session.id, change.commit)
}
