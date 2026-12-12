// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ScheduleView, Session } from '@shared/protocol'
import { useStore } from '../../store'
import type { State } from '../../store/types'
import { firstRepeatOf, taskOfRun } from '../../store/schedule-selectors'
import { ScheduleClock } from '../icons'
import { repeatTip, runName } from './schedule-words'

export const runNameOf = (s: Pick<State, 'schedules'>, session: Session | undefined): string | undefined =>
  session?.scheduledRun ? runName(taskOfRun(s.schedules, session), session) : undefined

export function useRunName(session: Session | undefined): string | undefined {
  return useStore((s) => runNameOf(s, session))
}

export const repeatOf = (s: Pick<State, 'schedules'>, sessionId: string): ScheduleView | undefined => firstRepeatOf(s.schedules, sessionId)

export function RepeatMark({ repeat }: { repeat: ScheduleView | undefined }) {
  if (!repeat) return null
  return (
    <span className="rep" data-tip={repeatTip(repeat)}>
      <ScheduleClock className="rep-ck" />
    </span>
  )
}
