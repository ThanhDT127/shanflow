// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { HistoryVM } from '../../review/history/historyModel'
import { useStoreHistory } from '../review/useHistoryVm'
import { useCallback, useEffect, useMemo } from 'react'
import type { ChangesSummary, FileChange, VcsState } from '@shared/protocol'
import { useStore } from '../../store'
import { vcsOf } from '../../store/slices/review-vcs'
import { sessionStatus } from '../../store/session-status'
import type { ReviewOpenIntent } from '../../store/types'
import type { DockHeadVM } from '../review/reviewVm'
import { useCompareScope } from './useCompareScope'
import { offBranch } from '../review/reviewLogic'
import { useListStop } from '../lib/placement/ListStop'
import { usePushFlow, type PushFlow } from './push/usePushFlow'

export interface ChangesDockVM extends DockHeadVM {
  branchScoped: boolean
  vcs: VcsState | null
  openReview: (intent?: ReviewOpenIntent) => void
  openReviewWindow: () => void
  push: PushFlow
  history: HistoryVM
}

export function useChangesDockVm(activeId: string | null): ChangesDockVM {
  const changes = useStore((s) => (activeId ? s.changes[activeId] : undefined))
  const worktree = useStore((s) => s.sessions.find((x) => x.id === activeId)?.worktree ?? null)
  const turnRunning = useStore((s) => (activeId ? sessionStatus(s, activeId) === 'running' : false))
  const openReview = useStore((s) => s.openReview)
  const beside = !!useListStop()?.beside
  const openReviewWindow = useStore((s) => s.openReviewWindow)
  const enterTm = useStore((s) => s.enterTm)
  const vcs = useStore((s) => vcsOf(s, activeId))
  const probe = useStore((s) => s.probeReviewVcs)

  const { revScope, setRevScope, branchChanges } = useCompareScope(activeId)

  const workingSig = useMemo(
    () => (changes?.files ?? []).map((f) => `${f.path}\0${f.additions}\0${f.deletions}`).join('\n'),
    [changes]
  )
  const known = vcs != null
  useEffect(() => {
    if (!activeId || (turnRunning && known)) return
    void probe(activeId)
  }, [activeId, turnRunning, workingSig, known, probe])

  const branchScoped = revScope.kind === 'branch'
  const readOnly = offBranch(revScope) != null
  const activeSummary: ChangesSummary | null = branchScoped
    ? (branchChanges?.summary ?? null)
    : (changes ?? null)
  const files: FileChange[] = activeSummary?.files ?? []

  const reprobe = useCallback((): void => {
    if (activeId) void probe(activeId)
  }, [activeId, probe])
  const push = usePushFlow(activeId, reprobe)

  const history = useStoreHistory(activeId)
  return {
    history,
    activeId,
    worktree,
    changes,
    branchChanges,
    activeSummary,
    files,
    revScope,
    setRevScope,
    toggleTm: enterTm,
    branchScoped,
    readOnly,
    vcs,
    openReview: (intent?: ReviewOpenIntent) => void openReview(intent, beside),
    openReviewWindow,
    push
  }
}
