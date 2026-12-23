// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useShallow } from 'zustand/react/shallow'
import { useStore } from '../../../store'
import { stopTasksWith } from '../../../tasks/stop-tasks'
import { backgroundWork } from '../../../tasks/task-owner'
import { useStopAll } from '../../agents/useStopAll'
import { useT } from '../../../i18n'

export function BgStopAll({ sessionId, count }: { sessionId: string; count: number }) {
  const t = useT()
  const live = useStore(useShallow((s) => backgroundWork(s.tasks[sessionId])))
  const stopTask = useStore((s) => s.stopTask)
  const { footRef, armRef, verb, open, pending, arm, confirm } = useStopAll(
    live,
    count,
    stopTasksWith((...args) => stopTask(sessionId, ...args))
  )
  const tip = count === 1 ? t('schedules.bg.stopTask') : verb
  return (
    <div className="bg-stopfoot" ref={footRef}>
      <button
        ref={armRef}
        className="bg-stop"
        data-tip={tip}
        aria-label={tip}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={pending}
        onClick={arm}
      />
      {confirm}
    </div>
  )
}
