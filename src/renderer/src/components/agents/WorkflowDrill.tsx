// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useTasksSlide } from './BgTasksList'
import { useStore } from '../../store'
import { WORKFLOW_PLAN_DRILL, workflowAgentDrillIndex } from '../../store/workflow-agent-drill'
import { ThreadEngineContext, useSessionEngine } from '../thread/thread-engine'
import { WorkflowMonitor } from './WorkflowMonitor'
import { useListStop } from '../lib/placement/ListStop'
import { useT } from '../../i18n'

export function WorkflowDrill({ runId }: { runId: string }) {
  const top = useStore((s) => s.agentStack[s.agentStack.length - 1])
  const closeAgent = useStore((s) => s.closeAgent)
  const sessionId = useStore((s) => s.activeId ?? '')
  const engine = useSessionEngine(sessionId)
  const lt = useTasksSlide(runId)
  const beside = !!useListStop()?.beside
  const t = useT()
  return (
    <ThreadEngineContext.Provider value={{ sessionId, engine }}>
      <WorkflowMonitor
        key={runId}
        taskId={runId}
        agentIndex={workflowAgentDrillIndex(top)}
        planOpen={top === WORKFLOW_PLAN_DRILL}
        onClose={closeAgent}
        lead={beside ? false : lt.toggle}
        slide={!beside && lt.slide}
        heading={lt.cover ? t('schedules.bg.title') : undefined}
      />
    </ThreadEngineContext.Provider>
  )
}
