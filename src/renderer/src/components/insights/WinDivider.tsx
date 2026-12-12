// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { MessageKey } from '@shared/i18n'
import type { UsageFilters } from '@shared/protocol'
import { useT } from '../../i18n'

type Window = NonNullable<UsageFilters['window']>

const WINDOWS: Window[] = ['1d', '7d', '30d', 'all']
const SEG_LABEL: Record<Window, MessageKey> = {
  '1d': 'schedules.when.today',
  '7d': 'schedules.insights.window.7d',
  '30d': 'schedules.insights.window.30d',
  all: 'schedules.insights.window.all'
}

export function WinDivider({ window, onPick }: { window: Window; onPick: (w: Window) => void }): React.JSX.Element {
  const t = useT()
  return (
    <div className="win-divider">
      <span className="lbl">{t('schedules.insights.window.label')}</span>
      <div className="seg" data-tip={t('schedules.insights.window.tip')}>
        {WINDOWS.map((w) => (
          <button key={w} className={w === window ? 'on' : undefined} onClick={() => onPick(w)}>
            {t(SEG_LABEL[w])}
          </button>
        ))}
      </div>
      <span className="rule" />
    </div>
  )
}
