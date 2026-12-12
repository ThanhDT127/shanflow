// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { PlanStep } from '@shared/protocol'
import { FoldChevron } from '../thread/actions/FoldChevron'
import { PlanRows, planCount } from './PlanRows'
import { useT } from '../../i18n'

export function PlanFoldRow({ steps }: { steps: PlanStep[] }) {
  const [open, setOpen] = useState(false)
  const { done, total } = planCount(steps)
  const t = useT()
  const toggle = (): void => setOpen((o) => !o)
  return (
    <div className={`act plan-step${open ? ' open' : ''}`}>
      <div className="act-h expandable" onClick={toggle}>
        <svg className="act-tool" viewBox="0 0 16 16" stroke="currentColor" strokeWidth={1.4} aria-hidden="true">
          <rect x="2.5" y="2.5" width="4" height="4" rx=".8" />
          <path d="M9 4.5h5" />
          <rect x="2.5" y="9.5" width="4" height="4" rx=".8" />
          <path d="M9 11.5h5" />
        </svg>
        <span className="act-verb">{t('chrome.plan.title')}</span>
        <span className="pl-ct">{t('chrome.plan.count', { done, total })}</span>
        <FoldChevron
          open={open}
          label={t(open ? 'chrome.plan.hide' : 'chrome.plan.show')}
          chevClass="act-chev"
          onToggle={toggle}
        />
      </div>
      {open && (
        <div className="pl-list">
          <PlanRows steps={steps} />
        </div>
      )}
    </div>
  )
}
