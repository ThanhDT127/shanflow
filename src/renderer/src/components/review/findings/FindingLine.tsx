// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { FindingGlyph } from '../../changes/FindingCount'
import type { ChangesFinding } from '../../changes/findings'
import { useT } from '../../../i18n'

export function FindingLine({ it, onPick }: { it: ChangesFinding; onPick: (id: string) => void }) {
  const t = useT()
  return (
    <button type="button" className={`crc-fl${it.status === 'fixing' ? ' fixing' : ''}`} data-tip={t('review.finding.show')} onClick={() => onPick(it.id)}>
      <FindingGlyph fixing={it.status === 'fixing'} />
      <span className="crc-flt">{it.title}</span>
    </button>
  )
}
