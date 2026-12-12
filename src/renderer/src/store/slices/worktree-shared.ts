// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { MoveToWorktreeResult, ProjectId, ProjectWorktree, WorktreeBranchPick } from '@shared/protocol'
import { moveHeld } from '../worktree-move'
import { getT } from '../../i18n'

export const api = (): typeof window.api => window.api

export interface WorktreeRetry {
  projectId: ProjectId
  name: string
  pick: WorktreeBranchPick | null
  error: { field: 'name' | 'branch'; text: string }
}

export const nameUsed = (): string => getT()('chrome.wt.nameUsed')

export const refusalOf = (res: Exclude<MoveToWorktreeResult, { ok: true }>): WorktreeRetry['error'] => {
  if (res.reason === 'git') return { field: res.field, text: res.message }
  if (res.reason === 'busy') return { field: 'branch', text: moveHeld() }
  return { field: 'name', text: res.reason === 'duplicate' ? nameUsed() : getT()('chrome.wt.badName') }
}

export async function quietly<T>(read: () => Promise<T>): Promise<T | null> {
  try {
    return await read()
  } catch {
    return null
  }
}

export const withOne = (list: ProjectWorktree[] | undefined, wt: ProjectWorktree): ProjectWorktree[] => [
  ...(list ?? []).filter((w) => w.path !== wt.path),
  wt
]

