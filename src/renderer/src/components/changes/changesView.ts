// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BranchChanges, ChangesSummary, FileChange, SessionWorktree } from '@shared/protocol'
import type { TurnChangesScope } from '../../store/types'
import { reviewEmptyLine } from '../review/reviewLogic'
import { type ReviewScope } from './ScopeChip'
import { getT, type T } from '../../i18n'

export interface ChangesTreeView {
  files: FileChange[]
  hiddenByScope: number
  emptyMessage: string
  offer: { branch: string; base: string } | null
}

function branchEmpty(branchChanges: BranchChanges | null, base: string, branch: string | undefined, t: T): string {
  const none = t('review.empty.noDifferences', { base })
  if (branchChanges?.mergeBase != null) return none
  return reviewEmptyLine({ branchScoped: true, workingSummary: null, fileCount: 0, branchChanges, base, branch }, t) ?? none
}

export function changesTreeView(input: {
  dockFiles: FileChange[]
  changesScope: TurnChangesScope | null
  activeId: string | null
  branchScoped: boolean
  changes: ChangesSummary | undefined
  revScope: ReviewScope
  branchChanges: BranchChanges | null
  worktree: SessionWorktree | null
}, t: T = getT()): ChangesTreeView {
  const { dockFiles, changesScope, activeId, branchScoped, changes, revScope, branchChanges, worktree } = input
  const turnScoped = !branchScoped && changesScope != null && changesScope.sessionId === activeId
  const files = turnScoped ? dockFiles.filter((f) => changesScope.paths.includes(f.path)) : dockFiles
  const hiddenByScope = turnScoped ? dockFiles.length - files.length : 0
  const isolatedClean = !turnScoped && !branchScoped && worktree != null && changes?.isGit === true
  const emptyMessage = turnScoped
    ? t('review.empty.turnFilesGone')
    : revScope.kind === 'branch'
      ? branchEmpty(branchChanges, revScope.base, revScope.branch, t)
      : changes && !changes.isGit
        ? t('review.empty.notRepo')
        : isolatedClean
          ? t('review.empty.worktreeClean')
          : t('review.empty.noChangesHere')
  return {
    files,
    hiddenByScope,
    emptyMessage,
    offer: isolatedClean ? { branch: worktree.branch, base: worktree.base } : null
  }
}
