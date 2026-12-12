// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { UnpricedSlice } from '@shared/protocol'
import { formatTokens } from '../../store'
import { getT } from '../../i18n'

export const fmtUsd = (usd: number): string => getT().number(usd, { style: 'currency', currency: 'USD' })

function listed(parts: string[]): string {
  return parts.length < 2 ? parts.join('') : getT()('schedules.insights.cost.listTail', { head: parts.slice(0, -1).join(', '), last: parts.at(-1) ?? '' })
}

export function unpricedNote(unpriced: readonly UnpricedSlice[]): string | null {
  if (unpriced.length === 0) return null
  const t = getT()
  const what = listed(unpriced.map((u) => t('schedules.insights.cost.onModel', { tokens: formatTokens(u.tokens), model: u.model })))
  return t('schedules.insights.cost.leavesOut', { what })
}

export function CostFigure({ usd, unpriced }: { usd: number; unpriced: readonly UnpricedSlice[] }): React.JSX.Element {
  const note = unpricedNote(unpriced)
  return (
    <>
      {fmtUsd(usd)}
      {note && (
        <span className="part" data-tip={note}>
          +
        </span>
      )}
    </>
  )
}
