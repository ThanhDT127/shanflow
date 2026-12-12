// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useShallow } from 'zustand/react/shallow'
import { useStore } from '../../store'
import { turnRunning } from '../../store/session-status'
import { PlacementSwitcher } from '../lib/placement/PlacementSwitcher'
import { TASKS_MODES } from './tasks-modes'
import { rosterItems } from '../../tasks/roster-view'
import { TasksRoster } from './TasksRoster'
import { useT } from '../../i18n'
import { useSubAgentRuns } from './useSubAgentRuns'

export function TasksHeadControls() {
  const t = useT()
  const placement = useStore((s) => s.tasksAt ?? 'dock')
  const place = useStore((s) => s.placeTasks)
  const close = useStore((s) => s.closeTasks)
  return (
    <>
      <PlacementSwitcher
        placement={placement}
        allowedModes={TASKS_MODES}
        onPlacement={place}
        label={t('schedules.bg.placement')}
      />
      <button className="x-btn" onClick={close} aria-label={t('common.close')} data-tip={t('common.close')}>
        ✕
      </button>
    </>
  )
}

export function BgTasksList() {
  const t = useT()
  const activeId = useStore((s) => s.activeId)
  const items = useStore(useShallow((s) => rosterItems(s.activeId ? s.threads[s.activeId] : undefined)))
  const runs = useSubAgentRuns(activeId) ?? {}
  const tasks = useStore((s) => (activeId ? s.tasks[activeId] : undefined))
  const plans = useStore((s) => (activeId ? s.workflowPlans[activeId] : undefined))
  const localRunning = useStore((s) => turnRunning(s, activeId))
  const openAgent = useStore((s) => s.openAgent)
  const interrupt = useStore((s) => s.interrupt)
  return (
    <TasksRoster
      data={{ items, runs, tasks, plans, localRunning }}
      onOpen={openAgent}
      onStopAll={() => void (activeId && interrupt(activeId))}
      head={
        <div className="bt-list-head">
          <span className="bt-head-txt">
            <b>{t('schedules.bg.title')}</b>
          </span>
          <TasksHeadControls />
        </div>
      }
    />
  )
}
