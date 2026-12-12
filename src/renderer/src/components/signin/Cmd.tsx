// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useT } from '../../i18n'
import { useCopyFeedback } from '../lib/clipboard'

export function Cmd({ text }: { text: string }) {
  const { copied, copy } = useCopyFeedback(() => text)
  const t = useT()
  return (
    <span className="si-cmd">
      {text}
      <button type="button" onClick={copy}>
        {copied ? t('common.copied') : t('common.copy')}
      </button>
    </span>
  )
}
