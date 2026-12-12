// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useT } from '../../../i18n'
import { richFormat } from '../../../i18n/rich'
export function AnnotateHint({ spacing, identity }: { spacing: boolean; identity: boolean }): React.JSX.Element {
  const t = useT()
  const key = <kbd>Space</kbd>
  if (spacing) return <div className="an-hint">{richFormat((m) => t('files.annotate.hint.spacing', m), { key })}</div>
  const mode = identity ? 'identity' : 'area'
  return <div className="an-hint">{richFormat((m) => t('files.annotate.hint.mark', { ...m, mode }), { key })}</div>
}
