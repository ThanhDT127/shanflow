// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect } from 'react'
import type { AgentEngine, PlanUsageSample } from '@shared/protocol'
import { useStore } from '../../store'

const NONE: PlanUsageSample[] = []

export function usePlanHistory(engine: AgentEngine, enabled = true): PlanUsageSample[] {
  const reading = useStore((s) => (engine === 'claude' ? s.planUsage : s.engineLimits[engine]))
  const history = useStore((s) => s.planHistory[engine])
  const loadPlanHistory = useStore((s) => s.loadPlanHistory)

  useEffect(() => {
    if (enabled) void loadPlanHistory(engine)
  }, [engine, enabled, reading, loadPlanHistory])

  return enabled ? (history ?? NONE) : NONE
}
