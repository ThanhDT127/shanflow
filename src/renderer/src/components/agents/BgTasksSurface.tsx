// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef } from 'react'
import { useStore } from '../../store'
import { tasksDetailId, workflowDrillId } from '../../store/helpers'
import { overlayAbove } from '../../store/surface-ladder'
import { toolInWindow } from '../../store/tool-scope'
import { focusComposer } from '../lib/composerRecovery'
import { WorkflowDrill } from './WorkflowDrill'
import { BgTaskDetail } from './BgTaskDetail'
import { BgTasksList } from './BgTasksList'
import { useT } from '../../i18n'
import { ListSplit } from '../lib/placement/ListStop'
import type { TasksOverlay } from '../../store/slices/tasks-surface'

function claimed(e: KeyboardEvent, root: HTMLElement | null): boolean {
  const s = useStore.getState()
  return e.key !== 'Escape' || e.defaultPrevented || overlayAbove(s, 'agent') || s.agentStack.length > 1 || !!root?.querySelector('.vm.open, .stop-pop')
}

function useTasksEscape(root: React.RefObject<HTMLElement | null>, at: TasksOverlay | null): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (claimed(e, root.current)) return
      const inside = root.current?.contains(document.activeElement) === true
      if (!at && !inside) return
      e.preventDefault()
      e.stopPropagation()
      if (at === 'full') useStore.getState().placeTasks('dock')
      else if (at) useStore.getState().closeTasks()
      else focusComposer()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [root, at])
}

export function BgTasksSurface() {
  const t = useT()
  const runId = useStore(workflowDrillId)
  const detailId = useStore(tasksDetailId)
  const root = useStore((s) => s.agentStack[0])
  const at = useStore((s) => s.tasksAt)
  const held = useStore((s) => toolInWindow(s, 'tasks'))
  const rootRef = useRef<HTMLElement>(null)
  useTasksEscape(rootRef, at)
  useEffect(() => {
    if (held) useStore.getState().dismissTool('tasks')
  }, [held])
  if (held) return null
  return (
    <section ref={rootRef} className="bt-frame facet" aria-label={t('schedules.bg.title')}>
      <ListSplit
        tool="tasks"
        placement={at ?? 'dock'}
        list={<BgTasksList currentId={runId ?? (detailId && (root ?? detailId))} />}
        item={runId ? <WorkflowDrill runId={runId} /> : detailId ? <BgTaskDetail /> : null}
      />
    </section>
  )
}
