// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import { ENGINE_NAME } from '@shared/codex'
import type { AgentEngine, ExternalEngine, PlanUsageSample, UsageEngine } from '@shared/protocol'
import { useStore } from '../../store'
import { claudeKeySaved, claudePlanUsage } from '../../store/sign-in-state'
import { ENGINE_MARK } from '../icons'
import { useEngineLimits } from '../sidebar/useEngineLimits'
import { usePlanHistory } from './usePlanHistory'
import { PlanCard } from './PlanCard'
import { PlanAllLines } from './PlanAllLines'
import { claudePlan, hasCurve, limitsPlan, weeklyBucket, type EnginePlan } from './plan-engines'

function PlanMark({ engine }: { engine: AgentEngine }): React.JSX.Element {
  const Mark = ENGINE_MARK[engine]
  return <Mark className="eng-ic" role="img" aria-label={ENGINE_NAME[engine]} />
}

interface ShownPlan {
  plan: EnginePlan | null
  history: PlanUsageSample[]
  now: number
}

function useEnginePlan(engine: ExternalEngine, page: UsageEngine): ShownPlan {
  const ready = useStore((s) => s.engineAuth[engine]?.state === 'ready')
  const shown = ready && (page === engine || page === 'all')
  const { limits, now } = useEngineLimits(engine, shown)
  const history = usePlanHistory(engine, shown)
  return { plan: limitsPlan(limits, now), history, now }
}

function pickedPlan(engine: UsageEngine, [codex, agy]: [ShownPlan, ShownPlan], claudeShown: boolean): ShownPlan | undefined {
  if (engine === 'codex') return codex
  if (engine === 'antigravity') return agy
  const plans = [codex, agy].filter((e) => e.plan)
  return engine === 'all' && !claudeShown && plans.length === 1 ? plans[0] : undefined
}

export function PlanSection({
  engine,
  mixed,
  planCard,
  onPick
}: {
  engine: UsageEngine
  mixed: boolean
  planCard: boolean
  onPick: (engine: AgentEngine) => void
}): React.JSX.Element | null {
  const plan = useStore(claudePlanUsage)
  const onKey = useStore(claudeKeySaved)
  const refreshPlanUsage = useStore((s) => s.refreshPlanUsage)
  const [read, setRead] = useState(false)
  useEffect(() => {
    void refreshPlanUsage().then(() => setRead(true))
  }, [refreshPlanUsage])
  const ready = read || plan !== undefined
  const history = usePlanHistory('claude', plan !== undefined)
  const codex = useEnginePlan('codex', engine)
  const agy = useEnginePlan('antigravity', engine)
  const claude = plan ? claudePlan(plan) : null
  const all = [claude, codex.plan, agy.plan].filter((p): p is EnginePlan => p !== null)
  const picked = pickedPlan(engine, [codex, agy], !ready || claude !== null)

  if (picked) {
    if (!picked.plan) return null
    const curve = hasCurve(weeklyBucket(picked.plan.weekly), picked.history, picked.now)
    return <PlanCard reading={picked.plan} history={picked.history} curve={curve} ready mark={<PlanMark engine={picked.plan.engine} />} />
  }
  if (engine === 'all' && mixed && all.length > 1)
    return <PlanCard reading={null} history={[]} ready lines={<PlanAllLines plans={all} onPick={onPick} />} />
  if (!planCard || onKey) return null
  return <PlanCard reading={claude} history={history} ready={ready} mark={mixed && <PlanMark engine="claude" />} />
}
