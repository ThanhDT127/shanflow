// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ThreadItem } from '../../../store'
import { absoluteTime } from '../../../store/helpers'
import { BreakDown } from '../../icons'
import { IconCopyButton } from '../prose/CopyButton'
import { assistantText } from '../blocks'
import { TurnStat } from './TurnStat'
import { TurnGloss } from './TurnGloss'
import { RelShort } from './RelShort'
import { ForkButton } from './ForkChooser'
import { trace } from '../../lib/trace'
import { useT } from '../../../i18n'
import { richT } from '../../../i18n/rich'

const log = trace('thread')

export function TurnFoot({
  items,
  turnAt,
  anchorId,
  forkBefore,
  hold,
  onExplainSimply
}: {
  items: ThreadItem[]
  turnAt?: number | undefined
  anchorId: string
  forkBefore?: string | null | undefined
  hold?: boolean | undefined
  onExplainSimply?: (() => void) | undefined
}) {
  const t = useT()
  const tailActs = (
    <div className="tail-acts">
      <IconCopyButton
        className="tail-act"
        label={t('thread.question.copyAnswer')}
        tip={t('thread.question.copyAnswer')}
        getText={() => assistantText(items)}
        markdown
      />
      {forkBefore !== undefined && <ForkButton before={forkBefore} anchorId={anchorId} />}
      {onExplainSimply && (
        <button
          className="tail-act"
          aria-label={t('thread.turn.breakDown')}
          data-tip={t('thread.turn.breakDown')}
          onClick={() => {
            log('explain-simply', { anchorId })
            onExplainSimply()
          }}
        >
          <BreakDown />
        </button>
      )}
    </div>
  )

  return (
    <div className={`turn-foot${hold ? ' drain-hold' : ''}`}>
      <div className="tail-verbs">
        {tailActs}
        <TurnGloss items={items} />
      </div>
      <div className="tail-meta">
        {!!turnAt && (
          <span className="tail-time num" data-tip={absoluteTime(turnAt)}>
            {richT(t, 'thread.turn.ago', { time: <RelShort at={turnAt} /> })}
          </span>
        )}
        <TurnStat anchorId={anchorId} />
      </div>
    </div>
  )
}
