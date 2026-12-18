// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useCopyFeedback } from '../../lib/clipboard'
import { Check, Copy } from '../../icons'
import { useT } from '../../../i18n'

export function CodeCopyButton({ getText }: { getText: () => string }) {
  const t = useT()
  const { copied, copy } = useCopyFeedback(getText)
  const label = copied ? t('common.copied') : t('thread.code.copy')
  return (
    <button
      type="button"
      className={`code-copy${copied ? ' copied' : ''}`}
      aria-label={label}
      data-tip={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={copy}
    >
      {copied ? <Check /> : <Copy />}
    </button>
  )
}

export function IconCopyButton({
  className,
  label,
  tip,
  getText
}: {
  className: string
  label: string
  tip: string
  getText: () => string
}) {
  const { copied, copy } = useCopyFeedback(getText)
  return (
    <button
      className={`${className}${copied ? ' flash' : ''}`}
      aria-label={label}
      data-tip={tip}
      onMouseDown={(e) => e.preventDefault()}
      onClick={copy}
    >
      {copied ? <Check /> : <Copy />}
    </button>
  )
}
