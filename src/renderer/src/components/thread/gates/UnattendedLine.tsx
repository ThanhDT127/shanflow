// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { formatClock } from '@shared/schedule-time'
import { useStore } from '../../../store'
import { useT } from '../../../i18n'
import { ScheduleClock } from '../../icons'
import { richT } from '../../../i18n/rich'

export function UnattendedLine({ requestId, safe }: { requestId: string; safe: string }) {
  const t = useT()
  const at = useStore((s) => s.gateDeadlines[requestId])
  if (at === undefined) return null
  return (
    <div className="perm-unatt" data-tip={t('thread.unattended.tip')}>
      <ScheduleClock />
      <span>{richT(t, 'thread.unattended.line', { clock: <b>{formatClock(at)}</b> }, { safe })}</span>
    </div>
  )
}
