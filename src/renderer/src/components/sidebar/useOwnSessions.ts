// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useMemo } from 'react'
import type { ProjectWorktree, Session } from '@shared/protocol'
import { useStore } from '../../store'
import { ownSessions } from './task-runs'

export const shownWorktrees = (list: readonly ProjectWorktree[], showOutside: boolean): readonly ProjectWorktree[] =>
  showOutside ? list : list.filter((w) => !w.outside)

export function useOwnSessions(): Session[] {
  const sessions = useStore((s) => s.sessions)
  const schedules = useStore((s) => s.schedules)
  const worktrees = useStore((s) => s.worktrees)
  const showOutside = useStore((s) => s.showOutsideWorktrees)
  return useMemo(() => {
    const own = ownSessions(sessions, schedules)
    if (showOutside) return own
    const hidden = new Set(Object.values(worktrees).flatMap((list) => list.filter((w) => w.outside).map((w) => w.path)))
    return hidden.size ? own.filter((s) => !hidden.has(s.worktree?.path ?? '')) : own
  }, [sessions, schedules, worktrees, showOutside])
}
