// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect } from 'react'
import { useStore, type ThreadItem } from '../../store'
import { ensureSubAgentRuns } from '../../store/slices/subagent-runs'

export function useSubAgentRuns(sid: string | null): Record<string, ThreadItem[]> | undefined {
  useEffect(() => {
    if (sid) void ensureSubAgentRuns(useStore.setState, useStore.getState, sid)
  }, [sid])
  return useStore((s) => (sid ? s.subAgentRuns[sid] : undefined))
}
