// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef } from 'react'
import { onEscape } from '../lib/overlay/escape'
import { useConfirmKeys } from '../lib/overlay/useConfirmKeys'
import { useT } from '../../i18n'
import { useReturnFocus } from './focus'
import { Button } from '../controls'

export function DeleteSheet({ name, onDelete, onCancel }: { name: string; onDelete: () => void; onCancel: () => void }) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  useReturnFocus()
  useConfirmKeys(ref, true)
  const title = t('schedules.delete.title', { name })
  return (
    <div className="exit-scrim" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div
        ref={ref}
        className="sheet sch-del"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={onEscape(onCancel)}
      >
        <div className="sheet-head">
          <b>{title}</b>
        </div>
        <div className="sheet-actions">
          <Button variant="default" keys={{ key: 'Escape' }} autoFocus onClick={onCancel}>
            {t('schedules.delete.keep')}
          </Button>
          <Button variant="danger" data-tip={t('schedules.delete.tip')} onClick={onDelete}>
            {t('common.delete')}
          </Button>
        </div>
      </div>
    </div>
  )
}
