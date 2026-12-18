// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect } from 'react'
import { useStore } from '../../store'
import type { PlanUsage } from '@shared/protocol'

export function usePlanUsage(open: boolean): PlanUsage | undefined {
  const plan = useStore((s) => s.planUsage)
  const setPlanUsage = useStore((s) => s.setPlanUsage)
  const refreshPlanUsage = useStore((s) => s.refreshPlanUsage)

  useEffect(() => {
    if (useStore.getState().planUsage) return
    window.api
      .getSavedPlanUsage()
      .then((p) => p && !useStore.getState().planUsage && setPlanUsage(p))
      .catch(() => {})
  }, [setPlanUsage])

  useEffect(() => {
    if (open) void refreshPlanUsage()
  }, [open, refreshPlanUsage])

  return plan
}
