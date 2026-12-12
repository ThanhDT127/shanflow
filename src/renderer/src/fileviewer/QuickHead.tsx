// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { Close, PopOut } from '../components/icons'
import { ENTER, ESC, ownKeyTip } from '../components/lib/keyHint'
import { useT } from '../i18n'

export function QuickHead({
  title,
  actions,
  onOpenWindow,
  onClose
}: {
  title: ReactNode
  actions?: ReactNode | undefined
  onOpenWindow: () => void
  onClose?: (() => void) | undefined
}): React.JSX.Element {
  const t = useT()
  return (
    <div className="qv-head">
      {title}
      <span className="qv-acts">
        {actions}
        <button className="qv-ico" data-tip={t('files.quick.openWindow.tip')} {...ownKeyTip(ENTER)} aria-label={t('files.quick.openWindow.label')} onClick={onOpenWindow}>
          <PopOut />
        </button>
        {onClose && (
          <button className="qv-ico" data-tip={t('common.close')} {...ownKeyTip(ESC)} aria-label={t('common.close')} onClick={onClose}>
            <Close />
          </button>
        )}
      </span>
    </div>
  )
}
