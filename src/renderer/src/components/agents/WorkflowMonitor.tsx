// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect, useRef, type UIEvent } from 'react'
import { useStore } from '../../store'
import { WORKFLOW_PLAN_DRILL, workflowAgentDrillId } from '../../store/workflow-agent-drill'
import { WorkflowAgentView } from './WorkflowAgentView'
import { WorkflowPlanView } from './WorkflowPlanView'
import { WorkflowRunView } from './WorkflowRunView'
import { workflowAgent } from '../../tasks/workflow-progress'
import { findTask, planFor } from '../../tasks/task-fold'
import { workflowDisplayName, workflowLaunchError } from '../../tasks/workflow-anchor'
import { TasksHeadControls } from './BgTasksList'
import { useT } from '../../i18n'

const BackGlyph = () => (
  <svg viewBox="0 0 24 24">
    <path d="M15 18l-6-6 6-6" />
  </svg>
)
const backToRun = (): void => {
  const s = useStore.getState()
  s.popAgentTo(s.agentStack.length - 2)
}

const crumbOf = (agentLabel: string | undefined, page: string): string => agentLabel ?? page

export function WorkflowMonitor({
  taskId,
  agentIndex,
  planOpen = false,
  onClose,
  lead,
  slide,
  heading
}: {
  taskId: string
  agentIndex?: number | undefined
  planOpen?: boolean
  onClose: () => void
  lead: React.ReactNode
  slide?: React.ReactNode
  heading?: string | undefined
}) {
  const t = useT()
  const activeId = useStore((s) => s.activeId)
  const tasks = useStore((s) => (activeId ? s.tasks[activeId] : undefined))
  const workflowPlans = useStore((s) => (activeId ? s.workflowPlans[activeId] : undefined))
  const paneRef = useRef<HTMLDivElement>(null)
  const backRef = useRef<HTMLButtonElement>(null)
  const runTop = useRef(0)
  const opener = useRef<HTMLElement | null>(null)

  const task = findTask(tasks, taskId)
  const plan = planFor(workflowPlans, taskId, task)
  const launchError = useStore((s) =>
    workflowLaunchError(s.threads[s.activeId ?? '']?.find((it) => it.id === taskId))
  )
  const name = workflowDisplayName(plan, task)
  const agent = agentIndex === undefined ? undefined : workflowAgent(task, agentIndex)
  const page = agent ? agent.index : planOpen && plan ? WORKFLOW_PLAN_DRILL : undefined
  const deep = page !== undefined
  const crumb = crumbOf(agent?.label, page === WORKFLOW_PLAN_DRILL ? t('schedules.wf.plan') : name)

  useLayoutEffect(() => {
    if (paneRef.current) paneRef.current.scrollTop = page === undefined ? runTop.current : 0
    if (page !== undefined) backRef.current?.focus({ preventScroll: true })
    else opener.current?.focus({ preventScroll: true })
  }, [page])

  const remember = (e: UIEvent<HTMLElement>): void => {
    if (page === undefined) runTop.current = e.currentTarget.scrollTop
  }
  const open = (drillId: string): void => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    useStore.getState().drillAgent(drillId)
  }

  return (
    <>
      <div className="wfm" ref={paneRef} onScroll={remember}>
        <div className="wfm-win">
          <header className="topbar">
            {deep ? (
              <button ref={backRef} className="back" aria-label={t('schedules.bg.backTo', { name })} onClick={backToRun}>
                <BackGlyph /> <span className="bk-word">{name}</span>
              </button>
            ) : (
              lead
            )}
            <span className="crumb">
              <b>{heading ?? crumb}</b>
            </span>
            <span className="wfm-place">
              <TasksHeadControls />
            </span>
          </header>

          <div className="wfm-run" hidden={deep}>
            <WorkflowRunView
              task={task}
              plan={plan}
              name={name}
              launchError={task ? undefined : launchError}
              onClose={onClose}
              onOpenAgent={(index) => open(workflowAgentDrillId(index))}
              onOpenPlan={() => open(WORKFLOW_PLAN_DRILL)}
            />
          </div>

          {agent && (
            <WorkflowAgentView
              key={agent.index}
              task={task}
              agent={agent}
            />
          )}
          {page === WORKFLOW_PLAN_DRILL && plan && <WorkflowPlanView plan={plan} />}
        </div>
      </div>
      {slide}
    </>
  )
}
