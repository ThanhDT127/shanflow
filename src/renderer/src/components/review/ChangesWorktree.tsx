// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../store'
import { WorktreeLabel } from './WorktreeLabel'

export function ChangesWorktree(): React.JSX.Element | null {
  const branch = useStore((s) => s.sessions.find((x) => x.id === s.activeId)?.worktree?.branch)
  return branch ? <WorktreeLabel branch={branch} /> : null
}
