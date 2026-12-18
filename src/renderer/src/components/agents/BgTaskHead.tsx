// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { useT } from '../../i18n'

export function BgTaskHead({
  name,
  parentName,
  onBack,
  lead,
  controls
}: {
  lead?: ReactNode
  name: string
  parentName: string | undefined
  onBack?: (() => void) | undefined
  controls?: ReactNode
}) {
  const t = useT()
  const backTo = parentName ?? t('schedules.bg.title')
  return (
    <div className="bt-head">
      {lead}
      {onBack && (
        <button className="back-btn" data-tip={t('schedules.bg.backTo', { name: backTo })} aria-label={t('schedules.bg.backTo', { name: backTo })} onClick={onBack}>
          <svg viewBox="0 0 12 12">
            <path d="M7.5 2L3.5 6l4 4" />
          </svg>
          <span className="bk-word">{parentName ?? t('schedules.bg.tasksWord')}</span>
        </button>
      )}
      <b className="bt-name" data-tip={name}>
        {name}
      </b>
      {controls && <span className="bt-head-right">{controls}</span>}
    </div>
  )
}
