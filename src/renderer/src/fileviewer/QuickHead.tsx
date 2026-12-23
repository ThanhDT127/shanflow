// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { Check, Close, Copy, CopyPath, PopOut } from '../components/icons'
import { ENTER, ESC, ownKeyTip } from '../components/lib/keyHint'
import { useCopyFeedback } from '../components/lib/clipboard'
import { useT } from '../i18n'

export function QuickHead({
  title,
  actions,
  copyText,
  copyPath,
  onOpenWindow,
  onClose
}: {
  title: ReactNode
  actions?: ReactNode | undefined
  copyText?: (() => string) | undefined
  copyPath?: string | undefined
  onOpenWindow: () => void
  onClose?: (() => void) | undefined
}): React.JSX.Element {
  const t = useT()
  return (
    <div className="qv-head">
      {title}
      <span className="qv-acts">
        {actions}
        {copyText && <CopyIcon key={`text:${copyPath}`} name={t('files.quick.copy')} get={copyText} icon={<Copy />} />}
        {copyPath && <CopyIcon key={`path:${copyPath}`} name={t('files.quick.copyPath')} get={() => copyPath} icon={<CopyPath />} />}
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

function CopyIcon({ name, get, icon }: { name: string; get: () => string; icon: ReactNode }): React.JSX.Element {
  const t = useT()
  const { copied, copy } = useCopyFeedback(get)
  const tip = copied ? t('common.copied') : name
  return (
    <button className="qv-ico" data-tip={tip} aria-label={tip} onClick={copy}>
      {copied ? <Check /> : icon}
    </button>
  )
}
