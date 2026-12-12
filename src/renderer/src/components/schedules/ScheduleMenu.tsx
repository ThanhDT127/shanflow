// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef } from 'react'
import type { ScheduleView } from '@shared/protocol'
import { RailMenu, type MenuPos } from '../sidebar/RailMenu'
import { useT } from '../../i18n'
import { useReturnFocus } from './focus'
import { inSession, isRepeat, useScheduleActions } from './schedule-actions'

export function ScheduleMenu({
  view,
  pos,
  onClose,
  onDelete,
  trigger,
  page = false
}: {
  view: ScheduleView
  pos: MenuPos
  onClose: () => void
  onDelete: () => void
  trigger: React.RefObject<HTMLButtonElement | null>
  page?: boolean
}) {
  const t = useT()
  const act = useScheduleActions()
  const ref = useRef<HTMLDivElement>(null)
  const opener = useReturnFocus()
  useEffect(() => ref.current?.querySelector('button')?.focus(), [])
  const item = (label: string, run: () => void, danger = false) => (
    <button
      type="button"
      role="menuitem"
      className={danger ? 'danger' : undefined}
      onClick={() => {
        opener?.focus()
        onClose()
        run()
      }}
    >
      {label}
    </button>
  )
  const pause = item(t(view.enabled ? 'schedules.menu.pause' : 'schedules.menu.resume'), () => act.setEnabled(view, !view.enabled))
  return (
    <RailMenu pos={pos} onClose={onClose} className="sch-menu" menuRef={ref} alsoInside={[trigger]}>
      <div role="menu" aria-label={t('schedules.menu.label')}>
        {inSession(view) ? (
          <>
            {isRepeat(view) && item(t('schedules.menu.openSession'), () => act.openRepeat(view))}
            {!page && pause}
            {!page && item(t('schedules.menu.edit'), () => act.edit(view))}
            <div className="rail-div" />
            {item(t('common.stop'), () => act.stop(view), true)}
          </>
        ) : (
          <>
            {!page && item(t(view.running ? 'schedules.menu.openRun' : 'schedules.menu.runNow'), () => act.runNow(view))}
            {!page && pause}
            {!page && item(t('schedules.menu.edit'), () => act.edit(view))}
            {item(t('schedules.menu.duplicate'), () => act.duplicate(view))}
            <div className="rail-div" />
            {item(t('schedules.menu.delete'), onDelete, true)}
          </>
        )}
      </div>
    </RailMenu>
  )
}

export const menuUnder = (el: HTMLElement): MenuPos => {
  const r = el.getBoundingClientRect()
  return { x: r.left, y: r.bottom }
}
