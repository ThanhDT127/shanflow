// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { TerminalSnapshot } from '@shared/protocol'
import type { TerminalTag } from '../../store/types'
import { fmtTokens } from '../lib/format'
import { useEscape } from '../lib/overlay/escape'
import { ESC, ownKeyTip } from '../lib/keyHint'
import { Dot, FactGap, Facts } from '../lib/FactDot'
import { getT, useT } from '../../i18n'

const CHARS_PER_TOKEN = 3

function costLine(snap: TerminalSnapshot | null | undefined): string {
  if (snap === undefined) return ''
  if (snap === null) return getT()('composer.termPeek.closedCost')
  const { text, cut } = snap.excerpt
  const lines = text ? text.split('\n').length : 0
  const tokenCount = Math.ceil(text.length / CHARS_PER_TOKEN)
  const params = { count: lines, n: String(lines), tokenCount, tokens: fmtTokens(tokenCount) }
  return getT()(cut ? 'composer.termPeek.costCut' : 'composer.termPeek.cost', params)
}

export function TermPeek({ tag, onClose }: { tag: TerminalTag; onClose: () => void }) {
  const t = useT()
  const [snap, setSnap] = useState<TerminalSnapshot | null | undefined>(undefined)

  useEffect(() => {
    let live = true
    setSnap(undefined)
    window.api.terminalSnapshot(tag.terminalId).then(
      (s) => live && setSnap(s),
      () => live && setSnap(null)
    )
    return () => {
      live = false
    }
  }, [tag.terminalId])

  useEscape(true, onClose)

  const body =
    snap === undefined
      ? t('composer.termPeek.reading')
      : snap === null
        ? t('composer.termPeek.closed')
        : snap.excerpt.text || t('composer.termPeek.empty')
  const cost = costLine(snap)
  return (
    <div className="ref-peek term-peek">
      <div className="pk-head">
        <span className="pk-g">&gt;_</span>
        <span className="pk-slot">{tag.name}</span>
        <span className="count">
          {cost && (
            <>
              <Dot />
              <FactGap />
              <Facts text={cost.slice(2)} />
            </>
          )}
        </span>
        <button className="pk-x" data-tip={t('common.close')} {...ownKeyTip(ESC)} aria-label={t('common.close')} onClick={onClose}>
          ×
        </button>
      </div>
      <div className="pk-body" role="document" aria-label={t('composer.termPeek.label', { name: tag.name })}>
        {body}
      </div>
    </div>
  )
}
