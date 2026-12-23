// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../../store'
import { WINDOW_GLYPH } from '../../lib/placement/icons'
import { Crest } from '../actions/Crest'
import { keyTip } from '../../lib/chords'
import { LineDot } from './Band'
import { BgStopAll } from './BgStopAll'
import { getT, useT } from '../../../i18n'

const countWords = (count: number): string => getT()('thread.bg.count', { count })

export function BgTasksFact({
  sessionId,
  count,
  withDot,
  inWindow,
  live
}: {
  sessionId: string
  count: number
  withDot: boolean
  inWindow: boolean
  live?: boolean
}) {
  const t = useT()
  const words = countWords(count)
  return (
    <div className="bg-seg">
      <button
        className={`bg-open${withDot ? ' plan-fact num' : ''}${inWindow ? ' in-window' : ''}`}
        data-tip={t(inWindow ? 'thread.bg.tipWindow' : 'thread.bg.tip')}
        {...keyTip('rail.tasks')}
        aria-label={inWindow ? t('thread.bg.inWindow', { words }) : words}
        onClick={() => useStore.getState().focusBackgroundTasks()}
      >
        {withDot && <LineDot />}
        <Crest text={words} active={!!live} className="bg-live" />
        {inWindow && (
          <span className="bg-win" aria-hidden="true">
            {WINDOW_GLYPH}
          </span>
        )}
      </button>
      {count > 0 && <BgStopAll sessionId={sessionId} count={count} />}
    </div>
  )
}
